#include "Bus.h"

#include <algorithm>
#include <cmath>

namespace AudioEngine {

namespace {
constexpr float masterGainSmoothingMilliseconds = 10.0f;
constexpr float masterGainMaximum = 1.5f;

float masterGainBalance(float gain, float balance, bool left) noexcept {
    if (left) return gain * (balance <= 0.0f ? 1.0f : 1.0f - balance);

    return gain * (balance >= 0.0f ? 1.0f : 1.0f + balance);
}
}  // namespace

void Bus::prepare(double newSampleRate, int newMaximumBlockSize, int newNumChannels) {
    jassert(newSampleRate > 0.0);
    jassert(newMaximumBlockSize > 0);
    jassert(newNumChannels > 0);

    sampleRate = newSampleRate;
    maximumBlockSize = juce::jmax(1, newMaximumBlockSize);
    numChannels = juce::jmax(1, newNumChannels);

    mixBuffer.setSize(numChannels, maximumBlockSize, false, true, true);
    mixBuffer.clear();

    limiter.prepare(sampleRate, masterLimiterThresholdDb.load(std::memory_order_relaxed));

    masterChain.prepare(sampleRate, maximumBlockSize, numChannels);
    masterMidi.clear();

    const float smoothingSamples =
        juce::jmax(1.0f, masterGainSmoothingMilliseconds * 0.001f *
                             static_cast<float>(juce::jmax(1.0, sampleRate)));
    masterGainCoefficient = 1.0f - std::exp(-1.0f / smoothingSamples);
    masterGain = masterGainTarget.load(std::memory_order_relaxed);
    masterBalance = masterBalanceTarget.load(std::memory_order_relaxed);
}

void Bus::releaseResources() {
    mixBuffer.setSize(0, 0);
    masterChain.releaseResources();
    masterMidi.clear();
    limiter.reset();
}

void Bus::reset() noexcept {
    mixBuffer.clear();
    masterChain.reset();
    masterMidi.clear();
    masterGain = masterGainTarget.load(std::memory_order_relaxed);
    masterBalance = masterBalanceTarget.load(std::memory_order_relaxed);
    limiter.reset();
}

void Bus::setMasterGain(float linearGain) noexcept {
    masterGainTarget.store(juce::jlimit(0.0f, masterGainMaximum, linearGain),
                           std::memory_order_relaxed);
}

float Bus::getMasterGain() const noexcept {
    return masterGainTarget.load(std::memory_order_relaxed);
}

void Bus::setMasterBalance(float balance) noexcept {
    masterBalanceTarget.store(juce::jlimit(-1.0f, 1.0f, balance), std::memory_order_relaxed);
}

float Bus::getMasterBalance() const noexcept {
    return masterBalanceTarget.load(std::memory_order_relaxed);
}

void Bus::setMasterLimiterThresholdDb(float thresholdDb) noexcept {
    const float clamped = MasterLimiter::clampThresholdDb(thresholdDb);

    masterLimiterThresholdDb.store(clamped, std::memory_order_relaxed);
    limiter.setThresholdDb(clamped);
}

float Bus::getMasterLimiterThresholdDb() const noexcept {
    return masterLimiterThresholdDb.load(std::memory_order_relaxed);
}

void Bus::beginBlock(int numSamples) noexcept {
    const int samples = juce::jmin(numSamples, mixBuffer.getNumSamples());

    if (samples > 0) mixBuffer.clear(0, samples);
}

void Bus::add(const juce::AudioBuffer<float>& source, int numSamples) noexcept {
    const int samples = juce::jmin(numSamples, mixBuffer.getNumSamples(), source.getNumSamples());
    const int channels = juce::jmin(numChannels, source.getNumChannels());

    if (samples <= 0) return;

    for (int channel = 0; channel < channels; ++channel)
        mixBuffer.addFrom(channel, 0, source, channel, 0, samples);
}

void Bus::applyMasterGain(int numSamples) noexcept {
    const float gainTarget = masterGainTarget.load(std::memory_order_relaxed);
    const float balanceTarget = masterBalanceTarget.load(std::memory_order_relaxed);

    if (gainTarget == masterGain && balanceTarget == masterBalance) return;

    const int channels = mixBuffer.getNumChannels();

    for (int frame = 0; frame < numSamples; ++frame) {
        masterGain += masterGainCoefficient * (gainTarget - masterGain);

        if (std::abs(gainTarget - masterGain) < 1.0e-6f) masterGain = gainTarget;

        masterBalance += masterGainCoefficient * (balanceTarget - masterBalance);

        if (std::abs(balanceTarget - masterBalance) < 1.0e-6f) masterBalance = balanceTarget;

        const float left = masterGainBalance(masterGain, masterBalance, true);
        const float right = masterGainBalance(masterGain, masterBalance, false);

        for (int channel = 0; channel < channels; ++channel) {
            float factor = masterGain;

            if (channels >= 2) {
                if (channel == 0)
                    factor = left;
                else if (channel == 1)
                    factor = right;
            }

            mixBuffer.getWritePointer(channel)[frame] *= factor;
        }
    }
}

void Bus::finish(juce::AudioBuffer<float>& destination, int numSamples) noexcept {
    const int samples = juce::jmin(numSamples, mixBuffer.getNumSamples());

    if (samples <= 0) {
        destination.clear();
        return;
    }

    if (!masterFxEditing.load(std::memory_order_acquire) && !masterChain.isEmpty()) {
        masterMidi.clear();
        masterChain.process(mixBuffer, masterMidi);
    }

    applyMasterGain(samples);
    limiter.process(mixBuffer, samples);

    const int destinationChannels = destination.getNumChannels();
    const int copyChannels = juce::jmin(numChannels, destinationChannels);

    for (int channel = 0; channel < copyChannels; ++channel)
        destination.copyFrom(channel, 0, mixBuffer, channel, 0, samples);

    for (int channel = copyChannels; channel < destinationChannels; ++channel)
        destination.clear(channel, 0, destination.getNumSamples());

    for (int channel = 0; channel < copyChannels; ++channel)
        if (destination.getNumSamples() > samples)
            destination.clear(channel, samples, destination.getNumSamples() - samples);
}

}  // namespace AudioEngine
