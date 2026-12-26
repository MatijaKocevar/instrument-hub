#include "Reverb.h"

#include <algorithm>
#include <cmath>

namespace ihub::dsp {

namespace {
constexpr int maxSnapshotReadAttempts = 3;
constexpr double twoPi = 6.28318530717958647692;
constexpr float dcBlockerPole = 0.995f;
constexpr float inverseSqrt8 = 0.3535533905932738f;
constexpr float outputGain = 0.95f;

constexpr int delayLineCount = 8;
constexpr int diffuserCount = 4;

constexpr float lineDelayMs[delayLineCount] = {31.3f, 37.7f, 41.9f, 47.1f,
                                               53.3f, 59.9f, 67.3f, 73.9f};
constexpr float modulationDepthMs[delayLineCount] = {0.45f, 0.35f, 0.50f, 0.30f,
                                                     0.55f, 0.40f, 0.60f, 0.35f};
constexpr double lfoRateHz[delayLineCount] = {0.17, 0.23, 0.29, 0.31, 0.37, 0.41, 0.43, 0.47};

constexpr float diffuserDelayMs[diffuserCount] = {4.7f, 6.9f, 10.3f, 14.9f};
constexpr float diffuserFeedback[diffuserCount] = {0.55f, 0.55f, 0.52f, 0.52f};

constexpr int8_t hadamard[delayLineCount][delayLineCount] = {
    {1, 1, 1, 1, 1, 1, 1, 1},     {1, -1, 1, -1, 1, -1, 1, -1}, {1, 1, -1, -1, 1, 1, -1, -1},
    {1, -1, -1, 1, 1, -1, -1, 1}, {1, 1, 1, 1, -1, -1, -1, -1}, {1, -1, 1, -1, -1, 1, -1, 1},
    {1, 1, -1, -1, -1, -1, 1, 1}, {1, -1, -1, 1, -1, 1, 1, -1},
};

int scaledDelay(float milliseconds, double sampleRate) noexcept {
    const auto seconds = static_cast<double>(milliseconds) * 0.001;
    return juce::jmax(2, static_cast<int>(std::llround(seconds * sampleRate)));
}
}  // namespace

void Reverb::DelayLine::prepare(int size) {
    buffer.assign(static_cast<std::size_t>(juce::jmax(2, size)), 0.0f);
    reset();
}

void Reverb::DelayLine::reset() noexcept {
    std::fill(buffer.begin(), buffer.end(), 0.0f);
    writeIndex = 0;
}

float Reverb::DelayLine::read(float delaySamples) const noexcept {
    if (buffer.empty()) return 0.0f;

    const int size = static_cast<int>(buffer.size());
    float position = static_cast<float>(writeIndex) - delaySamples;

    if (position < 0.0f) position += static_cast<float>(size);

    const auto firstIndex = static_cast<int>(position);
    const float fraction = position - static_cast<float>(firstIndex);
    const int secondIndex = firstIndex + 1 >= size ? 0 : firstIndex + 1;

    return buffer[static_cast<std::size_t>(firstIndex)] * (1.0f - fraction) +
           buffer[static_cast<std::size_t>(secondIndex)] * fraction;
}

void Reverb::DelayLine::write(float sample) noexcept {
    if (buffer.empty()) return;

    buffer[static_cast<std::size_t>(writeIndex)] = sample;

    if (++writeIndex >= static_cast<int>(buffer.size())) writeIndex = 0;
}

void Reverb::Allpass::prepare(int size, float feedbackAmount) {
    buffer.assign(static_cast<std::size_t>(juce::jmax(2, size)), 0.0f);
    feedback = juce::jlimit(0.0f, 0.95f, feedbackAmount);
    reset();
}

void Reverb::Allpass::reset() noexcept {
    std::fill(buffer.begin(), buffer.end(), 0.0f);
    index = 0;
}

float Reverb::Allpass::process(float input) noexcept {
    if (buffer.empty()) return input;

    const float delayed = buffer[static_cast<std::size_t>(index)];
    const float output = delayed - feedback * input;

    buffer[static_cast<std::size_t>(index)] = input + feedback * output;

    if (++index >= static_cast<int>(buffer.size())) index = 0;

    return output;
}

void Reverb::InputChannel::reset() noexcept {
    preDelay.reset();

    for (auto& diffuser : diffusers) diffuser.reset();

    dcPrevIn = 0.0f;
    dcPrevOut = 0.0f;
}

Reverb::Reverb()
    : AudioProcessor(BusesProperties()
                         .withInput("Input", juce::AudioChannelSet::stereo(), true)
                         .withOutput("Output", juce::AudioChannelSet::stereo(), true)) {
    applied = computePublished();
    publishSettings();
    appliedVersion = snapshot.version.load(std::memory_order_acquire);
}

void Reverb::prepareToPlay(double sampleRate, int) {
    currentSampleRate = sampleRate > 0.0 ? sampleRate : 48000.0;
    maxPreDelaySamples = static_cast<int>(std::ceil(static_cast<double>(maxPreDelayMs) * 0.001 *
                                                    currentSampleRate)) +
                         8;

    for (auto& channel : inputChannels) {
        channel.preDelay.prepare(maxPreDelaySamples);

        for (int diffuser = 0; diffuser < numDiffusers; ++diffuser)
            channel.diffusers[static_cast<std::size_t>(diffuser)].prepare(
                scaledDelay(diffuserDelayMs[diffuser], currentSampleRate),
                diffuserFeedback[diffuser]);
    }

    for (int i = 0; i < sineTableSize; ++i)
        sineTable[static_cast<std::size_t>(i)] = static_cast<float>(
            std::sin(twoPi * static_cast<double>(i) / static_cast<double>(sineTableSize)));

    for (int line = 0; line < numDelayLines; ++line) {
        const auto base = scaledDelay(lineDelayMs[line], currentSampleRate);
        const auto modulation = static_cast<float>(modulationDepthMs[line]) * 0.001f *
                                static_cast<float>(currentSampleRate);

        baseDelaySamples[static_cast<std::size_t>(line)] = static_cast<float>(base);
        modulationDepthSamples[static_cast<std::size_t>(line)] = modulation;
        lfoIncrement[static_cast<std::size_t>(line)] =
            static_cast<float>(lfoRateHz[line] / currentSampleRate);
        delayLines[static_cast<std::size_t>(line)].prepare(
            static_cast<int>(std::ceil(static_cast<float>(base) + modulation)) + 4);
    }

    smoothingCoeff =
        static_cast<float>(1.0 - std::exp(-1.0 / (0.015 * juce::jmax(1.0, currentSampleRate))));

    applied = computePublished();
    publishSettings();
    appliedVersion = snapshot.version.load(std::memory_order_acquire);

    reset();
    prepared = true;

    setLatencySamples(0);
}

void Reverb::releaseResources() { prepared = false; }

void Reverb::reset() {
    for (auto& channel : inputChannels) channel.reset();

    for (int line = 0; line < numDelayLines; ++line) {
        const auto index = static_cast<std::size_t>(line);
        delayLines[index].reset();
        filterState[index] = 0.0f;
        lfoPhase[index] = static_cast<float>(line) * 0.137f;
    }

    smoothedFeedback = applied.feedback;
    smoothedDampingCoeff = applied.dampingCoeff;
    smoothedWidth = applied.width;
    smoothedMix = applied.mix;
    smoothedPreDelay = applied.preDelaySamples;
    smoothedOutputGain = applied.outputGain;
}

void Reverb::processBlock(juce::AudioBuffer<float>& buffer, juce::MidiBuffer&) {
    const juce::ScopedNoDenormals noDenormals;

    const int numChannels = buffer.getNumChannels();
    const int numSamples = buffer.getNumSamples();

    if (numChannels <= 0 || numSamples <= 0) return;

    if (!prepared) {
        buffer.clear();
        return;
    }

    if (!enabled.load(std::memory_order_relaxed)) return;

    const auto version = snapshot.version.load(std::memory_order_acquire);

    if (version != appliedVersion && (version & 1u) == 0u) {
        Published pending;

        if (readSnapshot(pending)) {
            applied = pending;
            appliedVersion = version;
        }
    }

    const auto target = applied;
    const bool stereo = numChannels >= 2;
    const int channelsToProcess = juce::jmin(numChannels, maxChannels);
    auto* const data = buffer.getArrayOfWritePointers();

    float feedback = smoothedFeedback;
    float dampingCoeff = smoothedDampingCoeff;
    float width = smoothedWidth;
    float mix = smoothedMix;
    float preDelay = smoothedPreDelay;
    float output = smoothedOutputGain;
    const float smoothing = smoothingCoeff;

    const auto processInput = [this](int channel, float dry, float preDelaySamples) noexcept {
        auto& state = inputChannels[static_cast<std::size_t>(channel)];
        const auto dcBlocked = dry - state.dcPrevIn + dcBlockerPole * state.dcPrevOut;

        state.dcPrevIn = dry;
        state.dcPrevOut = dcBlocked;

        float delayed = dcBlocked;

        if (preDelaySamples >= 1.0f) delayed = state.preDelay.read(preDelaySamples);

        state.preDelay.write(dcBlocked);

        for (auto& diffuser : state.diffusers) delayed = diffuser.process(delayed);

        return delayed;
    };

    std::array<float, numDelayLines> filtered{};
    std::array<float, numDelayLines> feedbackMix{};

    for (int sample = 0; sample < numSamples; ++sample) {
        feedback += (target.feedback - feedback) * smoothing;
        dampingCoeff += (target.dampingCoeff - dampingCoeff) * smoothing;
        width += (target.width - width) * smoothing;
        mix += (target.mix - mix) * smoothing;
        preDelay += (target.preDelaySamples - preDelay) * smoothing;
        output += (target.outputGain - output) * smoothing;

        const float dryLeft = data[0][sample];
        const float dryRight = stereo ? data[1][sample] : dryLeft;
        const float diffusedLeft = processInput(0, dryLeft, preDelay);
        const float diffusedRight = processInput(1, dryRight, preDelay);

        for (int line = 0; line < numDelayLines; ++line) {
            const auto index = static_cast<std::size_t>(line);
            const auto tableIndex =
                static_cast<int>(lfoPhase[index] * static_cast<float>(sineTableSize)) &
                (sineTableSize - 1);
            const float delay =
                baseDelaySamples[index] +
                sineTable[static_cast<std::size_t>(tableIndex)] * modulationDepthSamples[index];
            const float lineOutput = delayLines[index].read(delay);

            lfoPhase[index] += lfoIncrement[index];

            if (lfoPhase[index] >= 1.0f) lfoPhase[index] -= 1.0f;

            filterState[index] += (lineOutput - filterState[index]) * (1.0f - dampingCoeff);
            filtered[index] = filterState[index];
        }

        float leftSum = 0.0f;
        float rightSum = 0.0f;

        for (int line = 0; line < numDelayLines; ++line) {
            const auto index = static_cast<std::size_t>(line);
            const float value = filtered[index];
            leftSum += hadamard[2][index] > 0 ? value : -value;
            rightSum += hadamard[3][index] > 0 ? value : -value;
            feedbackMix[index] = value;
        }

        leftSum *= inverseSqrt8;
        rightSum *= inverseSqrt8;

        const float mid = 0.5f * (leftSum + rightSum);
        const float side = 0.5f * (leftSum - rightSum);
        const float wetLeft = (mid + width * side) * output * mix;
        const float wetRight = (mid - width * side) * output * mix;

        for (int step = 1; step < numDelayLines; step <<= 1) {
            for (int baseLine = 0; baseLine < numDelayLines; baseLine += step << 1) {
                for (int offset = 0; offset < step; ++offset) {
                    const auto first = static_cast<std::size_t>(baseLine + offset);
                    const auto second = static_cast<std::size_t>(baseLine + offset + step);
                    const float a = feedbackMix[first];
                    const float b = feedbackMix[second];
                    feedbackMix[first] = a + b;
                    feedbackMix[second] = a - b;
                }
            }
        }

        const float feedbackScale = inverseSqrt8 * feedback;

        for (int line = 0; line < numDelayLines; ++line) {
            const auto index = static_cast<std::size_t>(line);
            const float rightInjection = (line & 1) != 0 ? -diffusedRight : diffusedRight;
            const float injected = (diffusedLeft + rightInjection) * inverseSqrt8;
            delayLines[index].write(injected + feedbackMix[index] * feedbackScale);
        }

        const float dryGain = 1.0f - mix;

        if (stereo) {
            data[0][sample] = dryLeft * dryGain + wetLeft;
            data[1][sample] = dryRight * dryGain + wetRight;
        } else {
            data[0][sample] = dryLeft * dryGain + 0.5f * (wetLeft + wetRight);
        }
    }

    smoothedFeedback = feedback;
    smoothedDampingCoeff = dampingCoeff;
    smoothedWidth = width;
    smoothedMix = mix;
    smoothedPreDelay = preDelay;
    smoothedOutputGain = output;

    for (int channel = channelsToProcess; channel < numChannels; ++channel)
        buffer.clear(channel, 0, numSamples);
}

bool Reverb::isBusesLayoutSupported(const BusesLayout& layouts) const {
    const auto inputs = layouts.getMainInputChannelSet();
    const auto outputs = layouts.getMainOutputChannelSet();

    if (inputs != outputs) return false;

    return inputs == juce::AudioChannelSet::mono() || inputs == juce::AudioChannelSet::stereo();
}

ReverbSettings Reverb::clampSettings(const ReverbSettings& input) noexcept {
    ReverbSettings s = input;

    s.roomSize = juce::jlimit(minRoomSize, maxRoomSize, s.roomSize);
    s.damping = juce::jlimit(minDamping, maxDamping, s.damping);
    s.width = juce::jlimit(minWidth, maxWidth, s.width);
    s.mix = juce::jlimit(0.0f, 1.0f, s.mix);
    s.preDelayMs = juce::jlimit(minPreDelayMs, maxPreDelayMs, s.preDelayMs);

    return s;
}

Reverb::Published Reverb::computePublished() const noexcept {
    const auto clamped = clampSettings(settings);
    const auto rate = juce::jmax(1.0, currentSampleRate);
    const auto cutoff =
        15000.0f * static_cast<float>(std::pow(1800.0f / 15000.0f, clamped.damping));

    Published p;
    p.feedback = 0.66f + 0.26f * clamped.roomSize;
    p.dampingCoeff = static_cast<float>(std::exp(-twoPi * cutoff / rate));
    p.width = clamped.width;
    p.mix = clamped.mix;
    p.dryGain = 1.0f - clamped.mix;
    p.preDelaySamples = static_cast<float>(clamped.preDelayMs * 0.001 * rate);
    p.outputGain = outputGain;

    return p;
}

void Reverb::setSettings(const ReverbSettings& newSettings) {
    settings = clampSettings(newSettings);
    publishSettings();
}

ReverbSettings Reverb::getSettings() const noexcept { return settings; }

void Reverb::setRoomSize(float roomSize) {
    auto s = settings;
    s.roomSize = roomSize;
    setSettings(s);
}

void Reverb::setDamping(float damping) {
    auto s = settings;
    s.damping = damping;
    setSettings(s);
}

void Reverb::setWidth(float width) {
    auto s = settings;
    s.width = width;
    setSettings(s);
}

void Reverb::setMix(float mix) {
    auto s = settings;
    s.mix = mix;
    setSettings(s);
}

void Reverb::setPreDelayMs(float milliseconds) {
    auto s = settings;
    s.preDelayMs = milliseconds;
    setSettings(s);
}

void Reverb::setEnabled(bool shouldBeEnabled) {
    enabled.store(shouldBeEnabled, std::memory_order_relaxed);
}

bool Reverb::isEnabled() const noexcept { return enabled.load(std::memory_order_relaxed); }

void Reverb::publishSettings() noexcept {
    const auto publishedValues = computePublished();

    snapshot.version.fetch_add(1, std::memory_order_acq_rel);
    snapshot.values.store(publishedValues);
    snapshot.version.fetch_add(1, std::memory_order_release);
}

bool Reverb::readSnapshot(Published& destination) const noexcept {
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

void Reverb::getStateInformation(juce::MemoryBlock& destData) {
    juce::MemoryOutputStream stream(destData, false);

    stream.writeInt(1);
    stream.writeBool(isEnabled());
    stream.writeFloat(settings.roomSize);
    stream.writeFloat(settings.damping);
    stream.writeFloat(settings.width);
    stream.writeFloat(settings.mix);
    stream.writeFloat(settings.preDelayMs);
}

void Reverb::setStateInformation(const void* data, int sizeInBytes) {
    if (data == nullptr || sizeInBytes <= 0) return;

    juce::MemoryInputStream stream(static_cast<const void*>(data),
                                   static_cast<std::size_t>(sizeInBytes), false);

    if (stream.readInt() != 1) return;

    constexpr int expectedBytes = 4 + 1 + 5 * 4;

    if (sizeInBytes < expectedBytes) return;

    const auto shouldBeEnabled = stream.readBool();

    ReverbSettings restored;
    restored.roomSize = stream.readFloat();
    restored.damping = stream.readFloat();
    restored.width = stream.readFloat();
    restored.mix = stream.readFloat();
    restored.preDelayMs = stream.readFloat();

    setSettings(restored);
    setEnabled(shouldBeEnabled);
}

}  // namespace ihub::dsp
