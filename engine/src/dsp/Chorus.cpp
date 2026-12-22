#include "Chorus.h"

#include <algorithm>
#include <cmath>

namespace ihub::dsp {

namespace {
constexpr int maxSnapshotReadAttempts = 3;
constexpr float parameterSmoothingMs = 5.0f;
constexpr float minimumDelayMs = 0.5f;
constexpr double twoPi = 6.28318530717958647692;

float readCubic(const float* line, int size, float readPos) noexcept {
    while (readPos < 0.0f) readPos += static_cast<float>(size);

    int i1 = static_cast<int>(std::floor(readPos));

    if (i1 >= size) i1 -= size;

    const float fraction = readPos - static_cast<float>(std::floor(readPos));
    int i0 = i1 - 1;

    if (i0 < 0) i0 += size;

    int i2 = i1 + 1;

    if (i2 >= size) i2 -= size;

    int i3 = i2 + 1;

    if (i3 >= size) i3 -= size;

    const float y0 = line[i0];
    const float y1 = line[i1];
    const float y2 = line[i2];
    const float y3 = line[i3];
    const float c0 = y1;
    const float c1 = 0.5f * (y2 - y0);
    const float c2 = y0 - 2.5f * y1 + 2.0f * y2 - 0.5f * y3;
    const float c3 = 0.5f * (y3 - y0) + 1.5f * (y1 - y2);

    return ((c3 * fraction + c2) * fraction + c1) * fraction + c0;
}
}  // namespace

void Chorus::AtomicPublished::store(const Published& p) noexcept {
    phaseIncrement.store(p.phaseIncrement, std::memory_order_relaxed);
    baseDelaySamples.store(p.baseDelaySamples, std::memory_order_relaxed);
    modDepthSamples.store(p.modDepthSamples, std::memory_order_relaxed);
    feedback.store(p.feedback, std::memory_order_relaxed);
    stereoPhaseOffset.store(p.stereoPhaseOffset, std::memory_order_relaxed);
}

Chorus::Published Chorus::AtomicPublished::load() const noexcept {
    Published p;
    p.phaseIncrement = phaseIncrement.load(std::memory_order_relaxed);
    p.baseDelaySamples = baseDelaySamples.load(std::memory_order_relaxed);
    p.modDepthSamples = modDepthSamples.load(std::memory_order_relaxed);
    p.feedback = feedback.load(std::memory_order_relaxed);
    p.stereoPhaseOffset = stereoPhaseOffset.load(std::memory_order_relaxed);
    return p;
}

Chorus::Chorus()
    : AudioProcessor(BusesProperties()
                         .withInput("Input", juce::AudioChannelSet::stereo(), true)
                         .withOutput("Output", juce::AudioChannelSet::stereo(), true)) {
    applied = computePublished();
    publishSettings();
    appliedVersion = snapshot.version.load(std::memory_order_acquire);
}

void Chorus::prepareToPlay(double sampleRate, int) {
    currentSampleRate = sampleRate > 0.0 ? sampleRate : 48000.0;

    const auto lineSamples =
        static_cast<int>(std::ceil((static_cast<double>(maxDelayMs) + maxModulationDepthMs) *
                                   0.001 * currentSampleRate)) +
        8;

    delayLine.setSize(maxChannels, juce::jmax(16, lineSamples), false, true, false);
    parameterSmoothingCoeff = static_cast<float>(
        1.0 -
        std::exp(-1.0 / (static_cast<double>(parameterSmoothingMs) * 0.001 * currentSampleRate)));

    applied = computePublished();
    publishSettings();
    appliedVersion = snapshot.version.load(std::memory_order_acquire);

    reset();
    prepared = true;

    setLatencySamples(0);
}

void Chorus::releaseResources() { prepared = false; }

void Chorus::reset() {
    delayLine.clear();
    writeIndex = 0;
    lfoPhase = 0.0;

    smoothedIncrement = applied.phaseIncrement;
    smoothedBaseDelay = applied.baseDelaySamples;
    smoothedModDepth = applied.modDepthSamples;
    smoothedFeedback = applied.feedback;
    smoothedStereoOffset = applied.stereoPhaseOffset;
}

void Chorus::processBlock(juce::AudioBuffer<float>& buffer, juce::MidiBuffer&) {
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

    const int lineSize = delayLine.getNumSamples();

    if (lineSize < 8) {
        buffer.clear();
        return;
    }

    const int activeChannels = juce::jmin(numChannels, maxChannels);
    auto* const channels = buffer.getArrayOfWritePointers();
    float* lines[maxChannels] = {delayLine.getWritePointer(0), delayLine.getWritePointer(1)};
    const float minDelaySamples = juce::jmax(
        2.0f, juce::jmin(static_cast<float>(lineSize - 4),
                         minimumDelayMs * 0.001f * static_cast<float>(currentSampleRate)));
    const float maxDelaySamples = static_cast<float>(lineSize - 4);

    const auto target = applied;
    const float coeff = parameterSmoothingCoeff;
    int write = writeIndex;
    double phase = lfoPhase;
    float increment = smoothedIncrement;
    float baseDelay = smoothedBaseDelay;
    float modDepth = smoothedModDepth;
    float feedback = smoothedFeedback;
    float stereoOffset = smoothedStereoOffset;

    for (int frame = 0; frame < numSamples; ++frame) {
        increment += (target.phaseIncrement - increment) * coeff;
        baseDelay += (target.baseDelaySamples - baseDelay) * coeff;
        modDepth += (target.modDepthSamples - modDepth) * coeff;
        feedback += (target.feedback - feedback) * coeff;
        stereoOffset += (target.stereoPhaseOffset - stereoOffset) * coeff;

        const float lfoLeft = static_cast<float>(std::sin(phase));
        const float lfoRight = static_cast<float>(std::sin(phase + stereoOffset));

        for (int channel = 0; channel < activeChannels; ++channel) {
            const float lfo = channel == 0 || activeChannels < 2 ? lfoLeft : lfoRight;
            const float delaySamples =
                juce::jlimit(minDelaySamples, maxDelaySamples, baseDelay + modDepth * lfo);
            const float readPos = static_cast<float>(write) - delaySamples;
            const float delayed = readCubic(lines[channel], lineSize, readPos);
            const float dry = channels[channel][frame];

            lines[channel][write] = dry + delayed * feedback;
            channels[channel][frame] = dry + delayed * wetGain;
        }

        phase += static_cast<double>(increment);

        if (phase >= twoPi) phase -= twoPi;

        if (++write >= lineSize) write = 0;
    }

    writeIndex = write;
    lfoPhase = phase;
    smoothedIncrement = increment;
    smoothedBaseDelay = baseDelay;
    smoothedModDepth = modDepth;
    smoothedFeedback = feedback;
    smoothedStereoOffset = stereoOffset;

    for (int channel = activeChannels; channel < numChannels; ++channel)
        buffer.clear(channel, 0, numSamples);
}

bool Chorus::isBusesLayoutSupported(const BusesLayout& layouts) const {
    const auto inputs = layouts.getMainInputChannelSet();
    const auto outputs = layouts.getMainOutputChannelSet();

    if (inputs != outputs) return false;

    return inputs == juce::AudioChannelSet::mono() || inputs == juce::AudioChannelSet::stereo();
}

ChorusSettings Chorus::clampSettings(const ChorusSettings& input) noexcept {
    ChorusSettings s = input;

    s.rateHz = juce::jlimit(minRateHz, maxRateHz, s.rateHz);
    s.depth = juce::jlimit(minDepth, maxDepth, s.depth);
    s.delayMs = juce::jlimit(minDelayMs, maxDelayMs, s.delayMs);
    s.feedback = juce::jlimit(minFeedback, maxFeedback, s.feedback);
    s.stereoWidth = juce::jlimit(minStereoWidth, maxStereoWidth, s.stereoWidth);

    return s;
}

Chorus::Published Chorus::computePublished() const noexcept {
    const auto clamped = clampSettings(settings);
    const auto sampleRate =
        static_cast<float>(currentSampleRate > 0.0 ? currentSampleRate : 48000.0);

    Published p;
    p.phaseIncrement = static_cast<float>(twoPi) * clamped.rateHz / sampleRate;
    p.baseDelaySamples = clamped.delayMs * 0.001f * sampleRate;

    const float minDelaySamples = juce::jmax(2.0f, minimumDelayMs * 0.001f * sampleRate);
    const float maxModSamples = maxModulationDepthMs * 0.001f * sampleRate;
    const float availableDepth = juce::jmax(0.0f, p.baseDelaySamples - minDelaySamples);

    p.modDepthSamples = juce::jmin(clamped.depth * maxModSamples, availableDepth);
    p.feedback = clamped.feedback;
    p.stereoPhaseOffset = clamped.stereoWidth * juce::MathConstants<float>::halfPi;

    return p;
}

void Chorus::setSettings(const ChorusSettings& newSettings) {
    settings = clampSettings(newSettings);
    publishSettings();
}

ChorusSettings Chorus::getSettings() const noexcept { return settings; }

void Chorus::setRateHz(float value) {
    auto s = settings;
    s.rateHz = value;
    setSettings(s);
}

void Chorus::setDepth(float value) {
    auto s = settings;
    s.depth = value;
    setSettings(s);
}

void Chorus::setDelayMs(float value) {
    auto s = settings;
    s.delayMs = value;
    setSettings(s);
}

void Chorus::setFeedback(float value) {
    auto s = settings;
    s.feedback = value;
    setSettings(s);
}

void Chorus::setStereoWidth(float value) {
    auto s = settings;
    s.stereoWidth = value;
    setSettings(s);
}

void Chorus::publishSettings() noexcept {
    const auto publishedValues = computePublished();

    snapshot.version.fetch_add(1, std::memory_order_acq_rel);
    snapshot.values.store(publishedValues);
    snapshot.version.fetch_add(1, std::memory_order_release);
}

bool Chorus::readSnapshot(Published& destination) const noexcept {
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

void Chorus::getStateInformation(juce::MemoryBlock& destData) {
    juce::MemoryOutputStream stream(destData, false);

    stream.writeInt(1);
    stream.writeFloat(settings.rateHz);
    stream.writeFloat(settings.depth);
    stream.writeFloat(settings.delayMs);
    stream.writeFloat(settings.feedback);
    stream.writeFloat(settings.stereoWidth);
}

void Chorus::setStateInformation(const void* data, int sizeInBytes) {
    if (data == nullptr || sizeInBytes <= 0) return;

    juce::MemoryInputStream stream(data, static_cast<std::size_t>(sizeInBytes), false);

    if (stream.readInt() != 1) return;

    constexpr int expectedBytes = 4 + 5 * 4;

    if (sizeInBytes < expectedBytes) return;

    ChorusSettings restored;
    restored.rateHz = stream.readFloat();
    restored.depth = stream.readFloat();
    restored.delayMs = stream.readFloat();
    restored.feedback = stream.readFloat();
    restored.stereoWidth = stream.readFloat();

    setSettings(restored);
}

}  // namespace ihub::dsp
