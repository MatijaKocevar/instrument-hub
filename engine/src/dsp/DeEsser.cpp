#include "DeEsser.h"

#include <cmath>

namespace ihub::dsp {

namespace {
constexpr int maxSnapshotReadAttempts = 3;
constexpr float meterFloorDb = -120.0f;
constexpr float silenceFloor = 1.0e-5f;
constexpr float detectorAttackMs = 0.2f;
constexpr float detectorReleaseMs = 5.0f;
constexpr float kneeRatio = 0.5f;
constexpr double twoPi = 6.28318530717958647692;
}  // namespace

void DeEsser::AtomicPublished::store(const Published& p) noexcept {
    bandB0.store(p.bandB0, std::memory_order_relaxed);
    bandB1.store(p.bandB1, std::memory_order_relaxed);
    bandB2.store(p.bandB2, std::memory_order_relaxed);
    bandA1.store(p.bandA1, std::memory_order_relaxed);
    bandA2.store(p.bandA2, std::memory_order_relaxed);
    thresholdLinear.store(p.thresholdLinear, std::memory_order_relaxed);
    minGain.store(p.minGain, std::memory_order_relaxed);
    attackCoeff.store(p.attackCoeff, std::memory_order_relaxed);
    releaseCoeff.store(p.releaseCoeff, std::memory_order_relaxed);
    detectorAttackCoeff.store(p.detectorAttackCoeff, std::memory_order_relaxed);
    detectorReleaseCoeff.store(p.detectorReleaseCoeff, std::memory_order_relaxed);
}

DeEsser::Published DeEsser::AtomicPublished::load() const noexcept {
    Published p;
    p.bandB0 = bandB0.load(std::memory_order_relaxed);
    p.bandB1 = bandB1.load(std::memory_order_relaxed);
    p.bandB2 = bandB2.load(std::memory_order_relaxed);
    p.bandA1 = bandA1.load(std::memory_order_relaxed);
    p.bandA2 = bandA2.load(std::memory_order_relaxed);
    p.thresholdLinear = thresholdLinear.load(std::memory_order_relaxed);
    p.minGain = minGain.load(std::memory_order_relaxed);
    p.attackCoeff = attackCoeff.load(std::memory_order_relaxed);
    p.releaseCoeff = releaseCoeff.load(std::memory_order_relaxed);
    p.detectorAttackCoeff = detectorAttackCoeff.load(std::memory_order_relaxed);
    p.detectorReleaseCoeff = detectorReleaseCoeff.load(std::memory_order_relaxed);
    return p;
}

DeEsser::DeEsser()
    : AudioProcessor(BusesProperties()
                         .withInput("Input", juce::AudioChannelSet::stereo(), true)
                         .withOutput("Output", juce::AudioChannelSet::stereo(), true)) {
    applied = computePublished();
    publishSettings();
    appliedVersion = snapshot.version.load(std::memory_order_acquire);
    currentGain = 1.0f;
}

void DeEsser::prepareToPlay(double sampleRate, int) {
    currentSampleRate = sampleRate > 0.0 ? sampleRate : 48000.0;

    applied = computePublished();
    publishSettings();
    appliedVersion = snapshot.version.load(std::memory_order_acquire);

    reset();
    prepared = true;

    setLatencySamples(0);
}

void DeEsser::releaseResources() { prepared = false; }

void DeEsser::reset() {
    for (int channel = 0; channel < maxChannels; ++channel) {
        bandZ1[channel] = 0.0f;
        bandZ2[channel] = 0.0f;
    }

    detectorEnvelope = 0.0f;
    currentGain = 1.0f;
    reportedGainReductionDb.store(0.0f, std::memory_order_relaxed);
}

void DeEsser::processBlock(juce::AudioBuffer<float>& buffer, juce::MidiBuffer&) {
    const juce::ScopedNoDenormals noDenormals;

    const int numChannels = buffer.getNumChannels();
    const int numSamples = buffer.getNumSamples();

    if (numChannels <= 0 || numSamples <= 0) return;

    if (!prepared) {
        buffer.clear();
        return;
    }

    const auto version = snapshot.version.load(std::memory_order_acquire);

    if (version != appliedVersion && (version & 1u) == 0u) {
        Published pending;

        if (readSnapshot(pending)) {
            applied = pending;
            appliedVersion = version;
        }
    }

    auto* const channels = buffer.getArrayOfWritePointers();
    const auto published = applied;
    const int activeChannels = juce::jmin(numChannels, maxChannels);

    float envelope = detectorEnvelope;
    float gain = currentGain;

    for (int frame = 0; frame < numSamples; ++frame) {
        float bandPeak = 0.0f;

        for (int channel = 0; channel < activeChannels; ++channel) {
            const float input = channels[channel][frame];
            const float band = published.bandB0 * input + bandZ1[channel];

            bandZ1[channel] = published.bandB1 * input - published.bandA1 * band + bandZ2[channel];
            bandZ2[channel] = published.bandB2 * input - published.bandA2 * band;
            bandPeak = juce::jmax(bandPeak, std::abs(band));
        }

        const float detectorCoeff =
            bandPeak > envelope ? published.detectorAttackCoeff : published.detectorReleaseCoeff;
        envelope += (bandPeak - envelope) * detectorCoeff;

        const float threshold = juce::jmax(published.thresholdLinear, 1.0e-9f);
        const float ratio = envelope / threshold;
        const float fraction =
            ratio > 1.0f ? juce::jlimit(0.0f, 1.0f, (ratio - 1.0f) / kneeRatio) : 0.0f;
        const float targetGain = 1.0f - (1.0f - published.minGain) * fraction;
        const float gainCoeff = targetGain < gain ? published.attackCoeff : published.releaseCoeff;

        gain += (targetGain - gain) * gainCoeff;

        if (std::abs(targetGain - gain) < silenceFloor) gain = targetGain;

        for (int channel = 0; channel < numChannels; ++channel) channels[channel][frame] *= gain;
    }

    detectorEnvelope = envelope;
    currentGain = gain;
    reportedGainReductionDb.store(juce::Decibels::gainToDecibels(gain, meterFloorDb),
                                  std::memory_order_relaxed);
}

bool DeEsser::isBusesLayoutSupported(const BusesLayout& layouts) const {
    const auto inputs = layouts.getMainInputChannelSet();
    const auto outputs = layouts.getMainOutputChannelSet();

    if (inputs != outputs) return false;

    return inputs == juce::AudioChannelSet::mono() || inputs == juce::AudioChannelSet::stereo();
}

DeEsserSettings DeEsser::clampSettings(const DeEsserSettings& input) noexcept {
    DeEsserSettings s = input;

    s.frequencyHz = juce::jlimit(minFrequencyHz, maxFrequencyHz, s.frequencyHz);
    s.bandwidth = juce::jlimit(minBandwidth, maxBandwidth, s.bandwidth);
    s.thresholdDb = juce::jlimit(minThresholdDb, maxThresholdDb, s.thresholdDb);
    s.reductionDb = juce::jlimit(minReductionDb, maxReductionDb, s.reductionDb);
    s.attackMs = juce::jlimit(minAttackMs, maxAttackMs, s.attackMs);
    s.releaseMs = juce::jlimit(minReleaseMs, maxReleaseMs, s.releaseMs);

    return s;
}

float DeEsser::onePoleCoefficient(float timeMs, double sampleRate) noexcept {
    const auto seconds = juce::jmax(1.0e-6f, timeMs * 0.001f);

    return 1.0f - std::exp(-1.0f / (seconds * static_cast<float>(sampleRate)));
}

DeEsser::Published DeEsser::computePublished() const noexcept {
    const auto clamped = clampSettings(settings);
    const auto sampleRate = currentSampleRate > 0.0 ? currentSampleRate : 48000.0;

    const float frequency =
        juce::jlimit(minFrequencyHz, static_cast<float>(sampleRate * 0.45), clamped.frequencyHz);
    const float octaveRatio = std::pow(2.0f, clamped.bandwidth);
    const float q = std::sqrt(octaveRatio) / juce::jmax(1.0e-3f, octaveRatio - 1.0f);
    const float w0 = static_cast<float>(twoPi) * frequency / static_cast<float>(sampleRate);
    const float cosW0 = std::cos(w0);
    const float alpha = std::sin(w0) / (2.0f * juce::jmax(0.1f, q));
    const float a0 = 1.0f + alpha;
    const float invA0 = 1.0f / a0;

    Published p;
    p.bandB0 = alpha * invA0;
    p.bandB1 = 0.0f;
    p.bandB2 = -alpha * invA0;
    p.bandA1 = -2.0f * cosW0 * invA0;
    p.bandA2 = (1.0f - alpha) * invA0;
    p.thresholdLinear = juce::Decibels::decibelsToGain(clamped.thresholdDb, meterFloorDb);
    p.minGain = juce::Decibels::decibelsToGain(-clamped.reductionDb, meterFloorDb);
    p.attackCoeff = onePoleCoefficient(clamped.attackMs, sampleRate);
    p.releaseCoeff = onePoleCoefficient(clamped.releaseMs, sampleRate);
    p.detectorAttackCoeff = onePoleCoefficient(detectorAttackMs, sampleRate);
    p.detectorReleaseCoeff = onePoleCoefficient(detectorReleaseMs, sampleRate);

    return p;
}

void DeEsser::setSettings(const DeEsserSettings& newSettings) {
    settings = clampSettings(newSettings);
    publishSettings();
}

DeEsserSettings DeEsser::getSettings() const noexcept { return settings; }

void DeEsser::setFrequencyHz(float value) {
    auto s = settings;
    s.frequencyHz = value;
    setSettings(s);
}

void DeEsser::setBandwidth(float value) {
    auto s = settings;
    s.bandwidth = value;
    setSettings(s);
}

void DeEsser::setThresholdDb(float value) {
    auto s = settings;
    s.thresholdDb = value;
    setSettings(s);
}

void DeEsser::setReductionDb(float value) {
    auto s = settings;
    s.reductionDb = value;
    setSettings(s);
}

void DeEsser::setAttackMs(float value) {
    auto s = settings;
    s.attackMs = value;
    setSettings(s);
}

void DeEsser::setReleaseMs(float value) {
    auto s = settings;
    s.releaseMs = value;
    setSettings(s);
}

float DeEsser::getGainReductionDb() const noexcept {
    return reportedGainReductionDb.load(std::memory_order_relaxed);
}

void DeEsser::publishSettings() noexcept {
    const auto publishedValues = computePublished();

    snapshot.version.fetch_add(1, std::memory_order_acq_rel);
    snapshot.values.store(publishedValues);
    snapshot.version.fetch_add(1, std::memory_order_release);
}

bool DeEsser::readSnapshot(Published& destination) const noexcept {
    for (int attempt = 0; attempt < maxSnapshotReadAttempts; ++attempt) {
        const auto before = snapshot.version.load(std::memory_order_acquire);

        if ((before & 1u) != 0u) continue;

        destination = snapshot.values.load();

        std::atomic_thread_fence(std::memory_order_acquire);

        const auto after = snapshot.version.load(std::memory_order_acquire);

        if (before == after) return true;
    }

    return false;
}

void DeEsser::getStateInformation(juce::MemoryBlock& destData) {
    juce::MemoryOutputStream stream(destData, false);

    stream.writeInt(1);
    stream.writeFloat(settings.frequencyHz);
    stream.writeFloat(settings.bandwidth);
    stream.writeFloat(settings.thresholdDb);
    stream.writeFloat(settings.reductionDb);
    stream.writeFloat(settings.attackMs);
    stream.writeFloat(settings.releaseMs);
}

void DeEsser::setStateInformation(const void* data, int sizeInBytes) {
    if (data == nullptr || sizeInBytes <= 0) return;

    juce::MemoryInputStream stream(data, static_cast<std::size_t>(sizeInBytes), false);

    if (stream.readInt() != 1) return;

    constexpr int expectedBytes = 4 + 6 * 4;

    if (sizeInBytes < expectedBytes) return;

    DeEsserSettings restored;
    restored.frequencyHz = stream.readFloat();
    restored.bandwidth = stream.readFloat();
    restored.thresholdDb = stream.readFloat();
    restored.reductionDb = stream.readFloat();
    restored.attackMs = stream.readFloat();
    restored.releaseMs = stream.readFloat();

    setSettings(restored);
}

}  // namespace ihub::dsp
