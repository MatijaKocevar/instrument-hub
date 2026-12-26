#pragma once

#include <juce_audio_processors_headless/juce_audio_processors_headless.h>

#include <array>
#include <atomic>
#include <cstdint>
#include <vector>

namespace ihub::dsp {

struct ReverbSettings {
    float roomSize = 0.6f;
    float damping = 0.5f;
    float width = 1.0f;
    float mix = 0.25f;
    float preDelayMs = 0.0f;

    bool operator==(const ReverbSettings&) const = default;
};

class Reverb final : public juce::AudioProcessor {
public:
    static constexpr float minRoomSize = 0.0f;
    static constexpr float maxRoomSize = 1.0f;
    static constexpr float minDamping = 0.0f;
    static constexpr float maxDamping = 1.0f;
    static constexpr float minWidth = 0.0f;
    static constexpr float maxWidth = 1.0f;
    static constexpr float minPreDelayMs = 0.0f;
    static constexpr float maxPreDelayMs = 200.0f;

    static constexpr double maxTailSeconds = 20.0;

    Reverb();
    ~Reverb() override = default;

    void prepareToPlay(double sampleRate, int maximumExpectedSamplesPerBlock) override;
    void releaseResources() override;
    void reset() override;

    using juce::AudioProcessor::processBlock;
    void processBlock(juce::AudioBuffer<float>& buffer, juce::MidiBuffer& midi) override;

    bool isBusesLayoutSupported(const BusesLayout& layouts) const override;

    bool hasEditor() const override { return false; }
    juce::AudioProcessorEditor* createEditor() override { return nullptr; }
    const juce::String getName() const override { return "IHub Reverb"; }
    bool acceptsMidi() const override { return false; }
    bool producesMidi() const override { return false; }
    double getTailLengthSeconds() const override { return maxTailSeconds; }

    int getNumPrograms() override { return 1; }
    int getCurrentProgram() override { return 0; }
    void setCurrentProgram(int) override {}
    const juce::String getProgramName(int) override { return "Default"; }
    void changeProgramName(int, const juce::String&) override {}

    void getStateInformation(juce::MemoryBlock& destData) override;
    void setStateInformation(const void* data, int sizeInBytes) override;

    void setSettings(const ReverbSettings& settings);
    ReverbSettings getSettings() const noexcept;

    void setRoomSize(float roomSize);
    void setDamping(float damping);
    void setWidth(float width);
    void setMix(float mix);
    void setPreDelayMs(float milliseconds);

    void setEnabled(bool shouldBeEnabled);
    bool isEnabled() const noexcept;

    bool isPrepared() const noexcept { return prepared; }

private:
    static constexpr int numDelayLines = 8;
    static constexpr int numDiffusers = 4;
    static constexpr int maxChannels = 2;
    static constexpr int sineTableSize = 1024;

    struct DelayLine {
        std::vector<float> buffer;
        int writeIndex = 0;

        void prepare(int size);
        void reset() noexcept;
        float read(float delaySamples) const noexcept;
        void write(float sample) noexcept;
    };

    struct Allpass {
        std::vector<float> buffer;
        int index = 0;
        float feedback = 0.6f;

        void prepare(int size, float feedbackAmount);
        void reset() noexcept;
        float process(float input) noexcept;
    };

    struct InputChannel {
        DelayLine preDelay;
        std::array<Allpass, numDiffusers> diffusers;
        float dcPrevIn = 0.0f;
        float dcPrevOut = 0.0f;

        void reset() noexcept;
    };

    struct Published {
        float feedback = 0.815f;
        float dampingCoeff = 0.3f;
        float width = 1.0f;
        float mix = 0.25f;
        float dryGain = 0.75f;
        float preDelaySamples = 0.0f;
        float outputGain = 0.7f;
    };

    struct AtomicPublished {
        std::atomic<float> feedback{0.815f};
        std::atomic<float> dampingCoeff{0.3f};
        std::atomic<float> width{1.0f};
        std::atomic<float> mix{0.25f};
        std::atomic<float> dryGain{0.75f};
        std::atomic<float> preDelaySamples{0.0f};
        std::atomic<float> outputGain{0.7f};

        void store(const Published& p) noexcept {
            feedback.store(p.feedback, std::memory_order_relaxed);
            dampingCoeff.store(p.dampingCoeff, std::memory_order_relaxed);
            width.store(p.width, std::memory_order_relaxed);
            mix.store(p.mix, std::memory_order_relaxed);
            dryGain.store(p.dryGain, std::memory_order_relaxed);
            preDelaySamples.store(p.preDelaySamples, std::memory_order_relaxed);
            outputGain.store(p.outputGain, std::memory_order_relaxed);
        }

        Published load() const noexcept {
            Published p;
            p.feedback = feedback.load(std::memory_order_relaxed);
            p.dampingCoeff = dampingCoeff.load(std::memory_order_relaxed);
            p.width = width.load(std::memory_order_relaxed);
            p.mix = mix.load(std::memory_order_relaxed);
            p.dryGain = dryGain.load(std::memory_order_relaxed);
            p.preDelaySamples = preDelaySamples.load(std::memory_order_relaxed);
            p.outputGain = outputGain.load(std::memory_order_relaxed);
            return p;
        }
    };

    struct Snapshot {
        AtomicPublished values;
        std::atomic<std::uint32_t> version{0};
    };

    static ReverbSettings clampSettings(const ReverbSettings& settings) noexcept;

    Published computePublished() const noexcept;
    void publishSettings() noexcept;
    bool readSnapshot(Published& destination) const noexcept;

    ReverbSettings settings;
    std::atomic<bool> enabled{true};

    double currentSampleRate = 48000.0;
    bool prepared = false;

    Snapshot snapshot;
    std::uint32_t appliedVersion = 0;
    Published applied;

    std::array<InputChannel, maxChannels> inputChannels;
    std::array<DelayLine, numDelayLines> delayLines;
    std::array<float, numDelayLines> baseDelaySamples{};
    std::array<float, numDelayLines> modulationDepthSamples{};
    std::array<float, numDelayLines> lfoPhase{};
    std::array<float, numDelayLines> lfoIncrement{};
    std::array<float, sineTableSize> sineTable{};
    std::array<float, numDelayLines> filterState{};

    float smoothedFeedback = 0.815f;
    float smoothedDampingCoeff = 0.3f;
    float smoothedWidth = 1.0f;
    float smoothedMix = 0.25f;
    float smoothedPreDelay = 0.0f;
    float smoothedOutputGain = 0.7f;
    float smoothingCoeff = 0.01f;
    int maxPreDelaySamples = 0;

    JUCE_DECLARE_NON_COPYABLE_WITH_LEAK_DETECTOR(Reverb)
};

}  // namespace ihub::dsp
