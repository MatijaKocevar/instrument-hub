#pragma once

#include <juce_audio_processors_headless/juce_audio_processors_headless.h>

#include <atomic>
#include <cstdint>

namespace ihub::dsp {

struct LimiterSettings {
    float thresholdDb = -0.3f;
    float releaseMs = 50.0f;
    float makeupDb = 0.0f;

    bool operator==(const LimiterSettings&) const = default;
};

class Limiter final : public juce::AudioProcessor {
public:
    static constexpr float minThresholdDb = -60.0f;
    static constexpr float maxThresholdDb = 0.0f;
    static constexpr float minReleaseMs = 1.0f;
    static constexpr float maxReleaseMs = 2000.0f;
    static constexpr float minMakeupDb = -24.0f;
    static constexpr float maxMakeupDb = 24.0f;

    Limiter();
    ~Limiter() override = default;

    void prepareToPlay(double sampleRate, int maximumExpectedSamplesPerBlock) override;
    void releaseResources() override;
    void reset() override;

    using juce::AudioProcessor::processBlock;
    void processBlock(juce::AudioBuffer<float>& buffer, juce::MidiBuffer& midi) override;

    bool isBusesLayoutSupported(const BusesLayout& layouts) const override;

    bool hasEditor() const override { return false; }
    juce::AudioProcessorEditor* createEditor() override { return nullptr; }
    const juce::String getName() const override { return "IHub Limiter"; }
    bool acceptsMidi() const override { return false; }
    bool producesMidi() const override { return false; }
    double getTailLengthSeconds() const override { return 0.0; }

    int getNumPrograms() override { return 1; }
    int getCurrentProgram() override { return 0; }
    void setCurrentProgram(int) override {}
    const juce::String getProgramName(int) override { return "Default"; }
    void changeProgramName(int, const juce::String&) override {}

    void getStateInformation(juce::MemoryBlock& destData) override;
    void setStateInformation(const void* data, int sizeInBytes) override;

    void setSettings(const LimiterSettings& settings);
    LimiterSettings getSettings() const noexcept;

    void setThresholdDb(float value);
    void setReleaseMs(float value);
    void setMakeupDb(float value);

    float getGainReductionDb() const noexcept;

    bool isPrepared() const noexcept { return prepared; }

private:
    struct Published {
        float threshold = 1.0f;
        float releaseCoeff = 0.0f;
        float makeupGain = 1.0f;
    };

    struct AtomicPublished {
        std::atomic<float> threshold{1.0f};
        std::atomic<float> releaseCoeff{0.0f};
        std::atomic<float> makeupGain{1.0f};

        void store(const Published& p) noexcept {
            threshold.store(p.threshold, std::memory_order_relaxed);
            releaseCoeff.store(p.releaseCoeff, std::memory_order_relaxed);
            makeupGain.store(p.makeupGain, std::memory_order_relaxed);
        }

        Published load() const noexcept {
            Published p;
            p.threshold = threshold.load(std::memory_order_relaxed);
            p.releaseCoeff = releaseCoeff.load(std::memory_order_relaxed);
            p.makeupGain = makeupGain.load(std::memory_order_relaxed);
            return p;
        }
    };

    struct Snapshot {
        AtomicPublished values;
        std::atomic<std::uint32_t> version{0};
    };

    static LimiterSettings clampSettings(const LimiterSettings& settings) noexcept;
    static float onePoleCoefficient(float timeMs, double sampleRate) noexcept;

    Published computePublished() const noexcept;
    void publishSettings() noexcept;
    bool readSnapshot(Published& destination) const noexcept;

    LimiterSettings settings;
    double currentSampleRate = 48000.0;
    bool prepared = false;

    Snapshot snapshot;
    std::uint32_t appliedVersion = 0;
    Published applied;

    float gain = 1.0f;
    float heldGainReductionDb = 0.0f;
    std::atomic<float> reportedGainReductionDb{0.0f};

    JUCE_DECLARE_NON_COPYABLE_WITH_LEAK_DETECTOR(Limiter)
};

}  // namespace ihub::dsp
