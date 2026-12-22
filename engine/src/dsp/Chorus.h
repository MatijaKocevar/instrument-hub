#pragma once

#include <juce_audio_processors_headless/juce_audio_processors_headless.h>

#include <atomic>
#include <cstdint>

namespace ihub::dsp {

struct ChorusSettings {
    float rateHz = 0.6f;
    float depth = 0.45f;
    float delayMs = 12.0f;
    float feedback = 0.15f;
    float stereoWidth = 0.5f;

    bool operator==(const ChorusSettings&) const = default;
};

class Chorus final : public juce::AudioProcessor {
public:
    static constexpr float minRateHz = 0.05f;
    static constexpr float maxRateHz = 8.0f;
    static constexpr float minDepth = 0.0f;
    static constexpr float maxDepth = 1.0f;
    static constexpr float minDelayMs = 1.0f;
    static constexpr float maxDelayMs = 40.0f;
    static constexpr float minFeedback = 0.0f;
    static constexpr float maxFeedback = 0.9f;
    static constexpr float minStereoWidth = 0.0f;
    static constexpr float maxStereoWidth = 1.0f;

    static constexpr float maxModulationDepthMs = 10.0f;
    static constexpr float wetGain = 0.5f;
    static constexpr int maxChannels = 2;

    Chorus();
    ~Chorus() override = default;

    void prepareToPlay(double sampleRate, int maximumExpectedSamplesPerBlock) override;
    void releaseResources() override;
    void reset() override;

    using juce::AudioProcessor::processBlock;
    void processBlock(juce::AudioBuffer<float>& buffer, juce::MidiBuffer& midi) override;

    bool isBusesLayoutSupported(const BusesLayout& layouts) const override;

    bool hasEditor() const override { return false; }
    juce::AudioProcessorEditor* createEditor() override { return nullptr; }
    const juce::String getName() const override { return "IHub Chorus"; }
    bool acceptsMidi() const override { return false; }
    bool producesMidi() const override { return false; }
    double getTailLengthSeconds() const override { return 0.5; }

    int getNumPrograms() override { return 1; }
    int getCurrentProgram() override { return 0; }
    void setCurrentProgram(int) override {}
    const juce::String getProgramName(int) override { return "Default"; }
    void changeProgramName(int, const juce::String&) override {}

    void getStateInformation(juce::MemoryBlock& destData) override;
    void setStateInformation(const void* data, int sizeInBytes) override;

    void setSettings(const ChorusSettings& newSettings);
    ChorusSettings getSettings() const noexcept;

    void setRateHz(float value);
    void setDepth(float value);
    void setDelayMs(float value);
    void setFeedback(float value);
    void setStereoWidth(float value);

    bool isPrepared() const noexcept { return prepared; }

private:
    struct Published {
        float phaseIncrement = 0.0f;
        float baseDelaySamples = 576.0f;
        float modDepthSamples = 0.0f;
        float feedback = 0.15f;
        float stereoPhaseOffset = 0.0f;
    };

    struct AtomicPublished {
        std::atomic<float> phaseIncrement{0.0f};
        std::atomic<float> baseDelaySamples{576.0f};
        std::atomic<float> modDepthSamples{0.0f};
        std::atomic<float> feedback{0.15f};
        std::atomic<float> stereoPhaseOffset{0.0f};

        void store(const Published& p) noexcept;
        Published load() const noexcept;
    };

    struct Snapshot {
        AtomicPublished values;
        std::atomic<std::uint32_t> version{0};
    };

    static ChorusSettings clampSettings(const ChorusSettings& settings) noexcept;

    Published computePublished() const noexcept;
    void publishSettings() noexcept;
    bool readSnapshot(Published& destination) const noexcept;

    ChorusSettings settings;
    double currentSampleRate = 48000.0;
    bool prepared = false;
    float parameterSmoothingCoeff = 0.004f;

    Snapshot snapshot;
    std::uint32_t appliedVersion = 0;
    Published applied;

    juce::AudioBuffer<float> delayLine;
    int writeIndex = 0;
    double lfoPhase = 0.0;

    float smoothedIncrement = 0.0f;
    float smoothedBaseDelay = 576.0f;
    float smoothedModDepth = 0.0f;
    float smoothedFeedback = 0.15f;
    float smoothedStereoOffset = 0.0f;

    JUCE_DECLARE_NON_COPYABLE_WITH_LEAK_DETECTOR(Chorus)
};

}  // namespace ihub::dsp
