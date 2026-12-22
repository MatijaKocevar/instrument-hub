#pragma once

#include <juce_audio_processors_headless/juce_audio_processors_headless.h>

#include <atomic>
#include <cstdint>

namespace ihub::dsp {

struct GateSettings {
    float thresholdDb = -40.0f;
    float rangeDb = -40.0f;
    float attackMs = 5.0f;
    float holdMs = 50.0f;
    float releaseMs = 150.0f;

    bool operator==(const GateSettings&) const = default;
};

class Gate final : public juce::AudioProcessor {
public:
    static constexpr float minThresholdDb = -80.0f;
    static constexpr float maxThresholdDb = 0.0f;
    static constexpr float minRangeDb = -80.0f;
    static constexpr float maxRangeDb = 0.0f;
    static constexpr float minAttackMs = 0.1f;
    static constexpr float maxAttackMs = 100.0f;
    static constexpr float minHoldMs = 0.0f;
    static constexpr float maxHoldMs = 1000.0f;
    static constexpr float minReleaseMs = 1.0f;
    static constexpr float maxReleaseMs = 2000.0f;
    static constexpr float hysteresisDb = 3.0f;

    Gate();
    ~Gate() override = default;

    void prepareToPlay(double sampleRate, int maximumExpectedSamplesPerBlock) override;
    void releaseResources() override;
    void reset() override;

    using juce::AudioProcessor::processBlock;
    void processBlock(juce::AudioBuffer<float>& buffer, juce::MidiBuffer& midi) override;

    bool isBusesLayoutSupported(const BusesLayout& layouts) const override;

    bool hasEditor() const override { return false; }
    juce::AudioProcessorEditor* createEditor() override { return nullptr; }
    const juce::String getName() const override { return "IHub Gate"; }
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

    void setSettings(const GateSettings& newSettings);
    GateSettings getSettings() const noexcept;

    void setThresholdDb(float value);
    void setRangeDb(float value);
    void setAttackMs(float value);
    void setHoldMs(float value);
    void setReleaseMs(float value);

    float getAttenuationDb() const noexcept;
    bool isOpen() const noexcept;

    bool isPrepared() const noexcept { return prepared; }

private:
    struct Published {
        float openThreshold = 0.01f;
        float openThresholdDb = -40.0f;
        float closeThreshold = 0.007f;
        float closeThresholdDb = -43.0f;
        float rangeGain = 0.01f;
        float attackCoeff = 0.0f;
        float releaseCoeff = 0.0f;
        int holdSamples = 0;
    };

    struct AtomicPublished {
        std::atomic<float> openThreshold{0.01f};
        std::atomic<float> openThresholdDb{-40.0f};
        std::atomic<float> closeThreshold{0.007f};
        std::atomic<float> closeThresholdDb{-43.0f};
        std::atomic<float> rangeGain{0.01f};
        std::atomic<float> attackCoeff{0.0f};
        std::atomic<float> releaseCoeff{0.0f};
        std::atomic<int> holdSamples{0};

        void store(const Published& p) noexcept;
        Published load() const noexcept;
    };

    struct Snapshot {
        AtomicPublished values;
        std::atomic<std::uint32_t> version{0};
    };

    static GateSettings clampSettings(const GateSettings& settings) noexcept;
    static float onePoleCoefficient(float timeMs, double sampleRate) noexcept;

    Published computePublished() const noexcept;
    void publishSettings() noexcept;
    bool readSnapshot(Published& destination) const noexcept;

    GateSettings settings;
    double currentSampleRate = 48000.0;
    bool prepared = false;

    Snapshot snapshot;
    std::uint32_t appliedVersion = 0;
    Published applied;

    bool openState = false;
    int holdSamplesRemaining = 0;
    float currentGain = 1.0f;
    std::atomic<float> reportedAttenuationDb{0.0f};
    std::atomic<bool> reportedOpen{false};

    JUCE_DECLARE_NON_COPYABLE_WITH_LEAK_DETECTOR(Gate)
};

}  // namespace ihub::dsp
