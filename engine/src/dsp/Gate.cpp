#include "Gate.h"

#include <cmath>

namespace ihub::dsp {

namespace {
constexpr int maxSnapshotReadAttempts = 3;
constexpr float detectorFloorDb = -120.0f;
constexpr float silenceFloor = 1.0e-6f;
}  // namespace

void Gate::AtomicPublished::store(const Published& p) noexcept {
    openThreshold.store(p.openThreshold, std::memory_order_relaxed);
    openThresholdDb.store(p.openThresholdDb, std::memory_order_relaxed);
    closeThreshold.store(p.closeThreshold, std::memory_order_relaxed);
    closeThresholdDb.store(p.closeThresholdDb, std::memory_order_relaxed);
    rangeGain.store(p.rangeGain, std::memory_order_relaxed);
    attackCoeff.store(p.attackCoeff, std::memory_order_relaxed);
    releaseCoeff.store(p.releaseCoeff, std::memory_order_relaxed);
    holdSamples.store(p.holdSamples, std::memory_order_relaxed);
}

Gate::Published Gate::AtomicPublished::load() const noexcept {
    Published p;
    p.openThreshold = openThreshold.load(std::memory_order_relaxed);
    p.openThresholdDb = openThresholdDb.load(std::memory_order_relaxed);
    p.closeThreshold = closeThreshold.load(std::memory_order_relaxed);
    p.closeThresholdDb = closeThresholdDb.load(std::memory_order_relaxed);
    p.rangeGain = rangeGain.load(std::memory_order_relaxed);
    p.attackCoeff = attackCoeff.load(std::memory_order_relaxed);
    p.releaseCoeff = releaseCoeff.load(std::memory_order_relaxed);
    p.holdSamples = holdSamples.load(std::memory_order_relaxed);
    return p;
}

Gate::Gate()
    : AudioProcessor(BusesProperties()
                         .withInput("Input", juce::AudioChannelSet::stereo(), true)
                         .withOutput("Output", juce::AudioChannelSet::stereo(), true)) {
    applied = computePublished();
    publishSettings();
    appliedVersion = snapshot.version.load(std::memory_order_acquire);
    currentGain = applied.rangeGain;
}

void Gate::prepareToPlay(double sampleRate, int) {
    currentSampleRate = sampleRate > 0.0 ? sampleRate : 48000.0;

    applied = computePublished();
    publishSettings();
    appliedVersion = snapshot.version.load(std::memory_order_acquire);

    reset();
    prepared = true;

    setLatencySamples(0);
}

void Gate::releaseResources() { prepared = false; }

void Gate::reset() {
    openState = false;
    holdSamplesRemaining = 0;
    currentGain = applied.rangeGain;
    reportedOpen.store(openState, std::memory_order_relaxed);
    reportedAttenuationDb.store(juce::Decibels::gainToDecibels(currentGain, detectorFloorDb),
                                std::memory_order_relaxed);
}

void Gate::processBlock(juce::AudioBuffer<float>& buffer, juce::MidiBuffer&) {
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

    bool open = openState;
    int holdRemaining = holdSamplesRemaining;
    float gain = currentGain;

    for (int frame = 0; frame < numSamples; ++frame) {
        float peak = 0.0f;

        for (int channel = 0; channel < numChannels; ++channel)
            peak = juce::jmax(peak, std::abs(channels[channel][frame]));

        if (!open) {
            if (peak >= published.openThreshold) {
                open = true;
                holdRemaining = published.holdSamples;
            }
        } else if (peak >= published.closeThreshold) {
            holdRemaining = published.holdSamples;
        } else if (holdRemaining > 0) {
            --holdRemaining;
        } else {
            open = false;
        }

        const float target = open ? 1.0f : published.rangeGain;
        const float coefficient = open ? published.attackCoeff : published.releaseCoeff;

        gain += (target - gain) * coefficient;

        if (std::abs(target - gain) < silenceFloor) gain = target;

        for (int channel = 0; channel < numChannels; ++channel)
            channels[channel][frame] *= gain;
    }

    openState = open;
    holdSamplesRemaining = holdRemaining;
    currentGain = gain;

    reportedOpen.store(open, std::memory_order_relaxed);
    reportedAttenuationDb.store(juce::Decibels::gainToDecibels(gain, detectorFloorDb),
                                std::memory_order_relaxed);
}

bool Gate::isBusesLayoutSupported(const BusesLayout& layouts) const {
    const auto inputs = layouts.getMainInputChannelSet();
    const auto outputs = layouts.getMainOutputChannelSet();

    if (inputs != outputs) return false;

    return inputs == juce::AudioChannelSet::mono() || inputs == juce::AudioChannelSet::stereo();
}

GateSettings Gate::clampSettings(const GateSettings& input) noexcept {
    GateSettings s = input;

    s.thresholdDb = juce::jlimit(minThresholdDb, maxThresholdDb, s.thresholdDb);
    s.rangeDb = juce::jlimit(minRangeDb, maxRangeDb, s.rangeDb);
    s.attackMs = juce::jlimit(minAttackMs, maxAttackMs, s.attackMs);
    s.holdMs = juce::jlimit(minHoldMs, maxHoldMs, s.holdMs);
    s.releaseMs = juce::jlimit(minReleaseMs, maxReleaseMs, s.releaseMs);

    return s;
}

float Gate::onePoleCoefficient(float timeMs, double sampleRate) noexcept {
    const auto seconds = juce::jmax(1.0e-6f, timeMs * 0.001f);

    return 1.0f - std::exp(-1.0f / (seconds * static_cast<float>(sampleRate)));
}

Gate::Published Gate::computePublished() const noexcept {
    const auto clamped = clampSettings(settings);

    Published p;
    p.openThresholdDb = clamped.thresholdDb;
    p.closeThresholdDb = clamped.thresholdDb - hysteresisDb;
    p.openThreshold = juce::Decibels::decibelsToGain(clamped.thresholdDb, detectorFloorDb);
    p.closeThreshold = juce::Decibels::decibelsToGain(p.closeThresholdDb, detectorFloorDb);
    p.rangeGain = juce::Decibels::decibelsToGain(clamped.rangeDb, detectorFloorDb);
    p.attackCoeff = onePoleCoefficient(clamped.attackMs, currentSampleRate);
    p.releaseCoeff = onePoleCoefficient(clamped.releaseMs, currentSampleRate);
    p.holdSamples = static_cast<int>(std::lround(clamped.holdMs * 0.001 * currentSampleRate));

    return p;
}

void Gate::setSettings(const GateSettings& newSettings) {
    settings = clampSettings(newSettings);
    publishSettings();
}

GateSettings Gate::getSettings() const noexcept { return settings; }

void Gate::setThresholdDb(float value) {
    auto s = settings;
    s.thresholdDb = value;
    setSettings(s);
}

void Gate::setRangeDb(float value) {
    auto s = settings;
    s.rangeDb = value;
    setSettings(s);
}

void Gate::setAttackMs(float value) {
    auto s = settings;
    s.attackMs = value;
    setSettings(s);
}

void Gate::setHoldMs(float value) {
    auto s = settings;
    s.holdMs = value;
    setSettings(s);
}

void Gate::setReleaseMs(float value) {
    auto s = settings;
    s.releaseMs = value;
    setSettings(s);
}

float Gate::getAttenuationDb() const noexcept {
    return reportedAttenuationDb.load(std::memory_order_relaxed);
}

bool Gate::isOpen() const noexcept { return reportedOpen.load(std::memory_order_relaxed); }

void Gate::publishSettings() noexcept {
    const auto publishedValues = computePublished();

    snapshot.version.fetch_add(1, std::memory_order_acq_rel);
    snapshot.values.store(publishedValues);
    snapshot.version.fetch_add(1, std::memory_order_release);
}

bool Gate::readSnapshot(Published& destination) const noexcept {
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

void Gate::getStateInformation(juce::MemoryBlock& destData) {
    juce::MemoryOutputStream stream(destData, false);

    stream.writeInt(1);
    stream.writeFloat(settings.thresholdDb);
    stream.writeFloat(settings.rangeDb);
    stream.writeFloat(settings.attackMs);
    stream.writeFloat(settings.holdMs);
    stream.writeFloat(settings.releaseMs);
}

void Gate::setStateInformation(const void* data, int sizeInBytes) {
    if (data == nullptr || sizeInBytes <= 0) return;

    juce::MemoryInputStream stream(data, static_cast<std::size_t>(sizeInBytes), false);

    if (stream.readInt() != 1) return;

    constexpr int expectedBytes = 4 + 5 * 4;

    if (sizeInBytes < expectedBytes) return;

    GateSettings restored;
    restored.thresholdDb = stream.readFloat();
    restored.rangeDb = stream.readFloat();
    restored.attackMs = stream.readFloat();
    restored.holdMs = stream.readFloat();
    restored.releaseMs = stream.readFloat();

    setSettings(restored);
}

}  // namespace ihub::dsp
