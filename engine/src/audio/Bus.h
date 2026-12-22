#pragma once

#include <juce_audio_basics/juce_audio_basics.h>

#include <atomic>

#include "FxChain.h"
#include "MasterLimiter.h"

namespace AudioEngine {

class Bus {
public:
    Bus() = default;

    void prepare(double sampleRate, int maximumBlockSize, int numChannels);

    void releaseResources();

    void reset() noexcept;

    void beginBlock(int numSamples) noexcept;

    void add(const juce::AudioBuffer<float>& source, int numSamples) noexcept;

    void finish(juce::AudioBuffer<float>& destination, int numSamples) noexcept;

    void setMasterGain(float linearGain) noexcept;
    float getMasterGain() const noexcept;

    void setMasterBalance(float balance) noexcept;
    float getMasterBalance() const noexcept;

    void setMasterLimiterThresholdDb(float thresholdDb) noexcept;
    float getMasterLimiterThresholdDb() const noexcept;

    FxChain& getMasterChain() noexcept { return masterChain; }
    const FxChain& getMasterChain() const noexcept { return masterChain; }

    void setMasterFxEditing(bool editing) noexcept {
        masterFxEditing.store(editing, std::memory_order_release);
    }

    bool isMasterFxEditing() const noexcept {
        return masterFxEditing.load(std::memory_order_acquire);
    }

    int getNumChannels() const noexcept { return numChannels; }
    int getMaximumBlockSize() const noexcept { return maximumBlockSize; }

    MasterLimiter& getLimiter() noexcept { return limiter; }
    const MasterLimiter& getLimiter() const noexcept { return limiter; }

    const juce::AudioBuffer<float>& getMixBuffer() const noexcept { return mixBuffer; }

private:
    void applyMasterGain(int numSamples) noexcept;

    juce::AudioBuffer<float> mixBuffer;
    MasterLimiter limiter;
    FxChain masterChain;
    juce::MidiBuffer masterMidi;
    std::atomic<float> masterGainTarget{1.0f};
    std::atomic<float> masterBalanceTarget{0.0f};
    std::atomic<float> masterLimiterThresholdDb{MasterLimiter::defaultThresholdDb};
    std::atomic<bool> masterFxEditing{false};
    float masterGain = 1.0f;
    float masterBalance = 0.0f;
    float masterGainCoefficient = 1.0f;
    double sampleRate = 48000.0;
    int maximumBlockSize = 0;
    int numChannels = 0;

    JUCE_DECLARE_NON_COPYABLE_WITH_LEAK_DETECTOR(Bus)
};

}  // namespace AudioEngine
