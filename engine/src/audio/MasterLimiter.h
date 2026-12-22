#pragma once

#include <juce_audio_basics/juce_audio_basics.h>

#include <atomic>

namespace AudioEngine {

class MasterLimiter {
public:
    static constexpr float defaultThresholdDb = -0.3f;
    static constexpr float minThresholdDb = -24.0f;
    static constexpr float maxThresholdDb = 0.0f;
    static constexpr float defaultReleaseMilliseconds = 50.0f;

    void prepare(double sampleRate, float thresholdDb = defaultThresholdDb,
                 float releaseMilliseconds = defaultReleaseMilliseconds) noexcept;

    void reset() noexcept;

    void process(juce::AudioBuffer<float>& buffer, int numSamples) noexcept;

    void setThresholdDb(float thresholdDb) noexcept;
    float getThresholdDb() const noexcept {
        return thresholdDbAtomic.load(std::memory_order_relaxed);
    }

    static float clampThresholdDb(float thresholdDb) noexcept;

    float getGainReductionDb() const noexcept;

    float getCurrentGain() const noexcept { return gain; }

private:
    std::atomic<float> thresholdDbAtomic{defaultThresholdDb};
    std::atomic<float> thresholdLinear{0.9660509f};
    float gain = 1.0f;
    float releaseCoefficient = 0.0f;
};

}  // namespace AudioEngine
