#pragma once

#include <juce_audio_processors_headless/juce_audio_processors_headless.h>

#include <atomic>
#include <cstdint>

namespace ihub::dsp {

struct DeEsserSettings {
    float frequencyHz = 6000.0f;
    float bandwidth = 1.5f;
    float thresholdDb = -30.0f;
    float reductionDb = 12.0f;
    float attackMs = 1.0f;
    float releaseMs = 80.0f;

    bool operator==(const DeEsserSettings&) const = default;
};

class DeEsser final : public juce::AudioProcessor {
public:
    static constexpr float minFrequencyHz = 2000.0f;
    static constexpr float maxFrequencyHz = 12000.0f;
    static constexpr float minBandwidth = 0.25f;
    static constexpr float maxBandwidth = 4.0f;
    static constexpr float minThresholdDb = -60.0f;
    static constexpr float maxThresholdDb = 0.0f;
    static constexpr float minReductionDb = 0.0f;
    static constexpr float maxReductionDb = 24.0f;
    static constexpr float minAttackMs = 0.1f;
    static constexpr float maxAttackMs = 100.0f;
    static constexpr float minReleaseMs = 1.0f;
    static constexpr float maxReleaseMs = 1000.0f;

    static constexpr int maxChannels = 2;

    DeEsser();
    ~DeEsser() override = default;

    void prepareToPlay(double sampleRate, int maximumExpectedSamplesPerBlock) override;
    void releaseResources() override;
    void reset() override;

    using juce::AudioProcessor::processBlock;
    void processBlock(juce::AudioBuffer<float>& buffer, juce::MidiBuffer& midi) override;

    bool isBusesLayoutSupported(const BusesLayout& layouts) const override;

    bool hasEditor() const override { return false; }
    juce::AudioProcessorEditor* createEditor() override { return nullptr; }
    const juce::String getName() const override { return "IHub De-Esser"; }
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

    void setSettings(const DeEsserSettings& newSettings);
    DeEsserSettings getSettings() const noexcept;

    void setFrequencyHz(float value);
    void setBandwidth(float value);
    void setThresholdDb(float value);
    void setReductionDb(float value);
    void setAttackMs(float value);
    void setReleaseMs(float value);

    float getGainReductionDb() const noexcept;

    bool isPrepared() const noexcept { return prepared; }

private:
    struct Published {
        float bandB0 = 0.0f;
        float bandB1 = 0.0f;
        float bandB2 = 0.0f;
        float bandA1 = 0.0f;
        float bandA2 = 0.0f;
        float thresholdLinear = 0.0316228f;
        float minGain = 0.2511886f;
        float attackCoeff = 0.0f;
        float releaseCoeff = 0.0f;
        float detectorAttackCoeff = 0.0f;
        float detectorReleaseCoeff = 0.0f;
    };

    struct AtomicPublished {
        std::atomic<float> bandB0{0.0f};
        std::atomic<float> bandB1{0.0f};
        std::atomic<float> bandB2{0.0f};
        std::atomic<float> bandA1{0.0f};
        std::atomic<float> bandA2{0.0f};
        std::atomic<float> thresholdLinear{0.0316228f};
        std::atomic<float> minGain{0.2511886f};
        std::atomic<float> attackCoeff{0.0f};
        std::atomic<float> releaseCoeff{0.0f};
        std::atomic<float> detectorAttackCoeff{0.0f};
        std::atomic<float> detectorReleaseCoeff{0.0f};

        void store(const Published& p) noexcept;
        Published load() const noexcept;
    };

    struct Snapshot {
        AtomicPublished values;
        std::atomic<std::uint32_t> version{0};
    };

    static DeEsserSettings clampSettings(const DeEsserSettings& settings) noexcept;
    static float onePoleCoefficient(float timeMs, double sampleRate) noexcept;

    Published computePublished() const noexcept;
    void publishSettings() noexcept;
    bool readSnapshot(Published& destination) const noexcept;

    DeEsserSettings settings;
    double currentSampleRate = 48000.0;
    bool prepared = false;

    Snapshot snapshot;
    std::uint32_t appliedVersion = 0;
    Published applied;

    float bandZ1[maxChannels] = {};
    float bandZ2[maxChannels] = {};
    float detectorEnvelope = 0.0f;
    float currentGain = 1.0f;
    std::atomic<float> reportedGainReductionDb{0.0f};

    JUCE_DECLARE_NON_COPYABLE_WITH_LEAK_DETECTOR(DeEsser)
};

}  // namespace ihub::dsp
