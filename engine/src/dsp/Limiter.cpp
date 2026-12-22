#include "Limiter.h"

#include <cmath>

namespace ihub::dsp {

namespace {
constexpr int maxSnapshotReadAttempts = 3;
constexpr float gainReductionDecay = 0.9f;
}  // namespace

Limiter::Limiter()
    : AudioProcessor(BusesProperties()
                         .withInput("Input", juce::AudioChannelSet::stereo(), true)
                         .withOutput("Output", juce::AudioChannelSet::stereo(), true)) {
    applied = computePublished();
    publishSettings();
    appliedVersion = snapshot.version.load(std::memory_order_acquire);
}

void Limiter::prepareToPlay(double sampleRate, int) {
    currentSampleRate = sampleRate > 0.0 ? sampleRate : 48000.0;

    reset();

    applied = computePublished();
    publishSettings();
    appliedVersion = snapshot.version.load(std::memory_order_acquire);

    prepared = true;

    setLatencySamples(0);
}

void Limiter::releaseResources() { prepared = false; }

void Limiter::reset() {
    gain = 1.0f;
    heldGainReductionDb = 0.0f;
    reportedGainReductionDb.store(0.0f, std::memory_order_relaxed);
}

void Limiter::processBlock(juce::AudioBuffer<float>& buffer, juce::MidiBuffer&) {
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
    const float threshold = applied.threshold;
    const float releaseCoeff = applied.releaseCoeff;
    const float makeupGain = applied.makeupGain;

    float currentGain = gain;
    float minimumGain = 1.0f;

    for (int frame = 0; frame < numSamples; ++frame) {
        float peak = 0.0f;

        for (int channel = 0; channel < numChannels; ++channel) {
            const float value = channels[channel][frame] * makeupGain;
            channels[channel][frame] = value;
            peak = juce::jmax(peak, std::abs(value));
        }

        if (peak > threshold) {
            const float requiredGain = threshold / peak;

            if (requiredGain < currentGain) currentGain = requiredGain;
        } else if (currentGain < 1.0f) {
            currentGain += releaseCoeff * (1.0f - currentGain);

            if (currentGain > 1.0f || 1.0f - currentGain < 1.0e-6f) currentGain = 1.0f;
        }

        if (currentGain < 1.0f) {
            const bool clamped = peak > threshold;

            for (int channel = 0; channel < numChannels; ++channel) {
                float value = channels[channel][frame] * currentGain;

                if (clamped) value = juce::jlimit(-threshold, threshold, value);

                channels[channel][frame] = value;
            }
        }

        if (currentGain < minimumGain) minimumGain = currentGain;
    }

    gain = currentGain;

    const float blockReductionDb = minimumGain <= 0.0f ? -100.0f : 20.0f * std::log10(minimumGain);
    const float decayed = heldGainReductionDb * gainReductionDecay;
    heldGainReductionDb = blockReductionDb < decayed ? blockReductionDb : decayed;
    reportedGainReductionDb.store(heldGainReductionDb, std::memory_order_relaxed);
}

bool Limiter::isBusesLayoutSupported(const BusesLayout& layouts) const {
    const auto inputs = layouts.getMainInputChannelSet();
    const auto outputs = layouts.getMainOutputChannelSet();

    if (inputs != outputs) return false;

    return inputs == juce::AudioChannelSet::mono() || inputs == juce::AudioChannelSet::stereo();
}

LimiterSettings Limiter::clampSettings(const LimiterSettings& input) noexcept {
    LimiterSettings s = input;

    s.thresholdDb = juce::jlimit(minThresholdDb, maxThresholdDb, s.thresholdDb);
    s.releaseMs = juce::jlimit(minReleaseMs, maxReleaseMs, s.releaseMs);
    s.makeupDb = juce::jlimit(minMakeupDb, maxMakeupDb, s.makeupDb);

    return s;
}

float Limiter::onePoleCoefficient(float timeMs, double sampleRate) noexcept {
    const auto seconds = juce::jmax(1.0e-6f, timeMs * 0.001f);

    return 1.0f - std::exp(-1.0f / (seconds * static_cast<float>(sampleRate)));
}

Limiter::Published Limiter::computePublished() const noexcept {
    const auto clamped = clampSettings(settings);

    Published p;
    p.threshold = juce::Decibels::decibelsToGain(clamped.thresholdDb, -100.0f);
    p.releaseCoeff = onePoleCoefficient(clamped.releaseMs, currentSampleRate);
    p.makeupGain = juce::Decibels::decibelsToGain(clamped.makeupDb);

    return p;
}

void Limiter::setSettings(const LimiterSettings& newSettings) {
    settings = clampSettings(newSettings);
    publishSettings();
}

LimiterSettings Limiter::getSettings() const noexcept { return settings; }

void Limiter::setThresholdDb(float value) {
    auto s = settings;
    s.thresholdDb = value;
    setSettings(s);
}

void Limiter::setReleaseMs(float value) {
    auto s = settings;
    s.releaseMs = value;
    setSettings(s);
}

void Limiter::setMakeupDb(float value) {
    auto s = settings;
    s.makeupDb = value;
    setSettings(s);
}

float Limiter::getGainReductionDb() const noexcept {
    return reportedGainReductionDb.load(std::memory_order_relaxed);
}

void Limiter::publishSettings() noexcept {
    const auto publishedValues = computePublished();

    snapshot.version.fetch_add(1, std::memory_order_acq_rel);
    snapshot.values.store(publishedValues);
    snapshot.version.fetch_add(1, std::memory_order_release);
}

bool Limiter::readSnapshot(Published& destination) const noexcept {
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

void Limiter::getStateInformation(juce::MemoryBlock& destData) {
    juce::MemoryOutputStream stream(destData, false);

    stream.writeInt(1);
    stream.writeFloat(settings.thresholdDb);
    stream.writeFloat(settings.releaseMs);
    stream.writeFloat(settings.makeupDb);
}

void Limiter::setStateInformation(const void* data, int sizeInBytes) {
    if (data == nullptr || sizeInBytes <= 0) return;

    juce::MemoryInputStream stream(data, static_cast<std::size_t>(sizeInBytes), false);

    if (stream.readInt() != 1) return;

    constexpr int expectedBytes = 4 + 3 * 4;

    if (sizeInBytes < expectedBytes) return;

    LimiterSettings restored;
    restored.thresholdDb = stream.readFloat();
    restored.releaseMs = stream.readFloat();
    restored.makeupDb = stream.readFloat();

    setSettings(restored);
}

}  // namespace ihub::dsp
