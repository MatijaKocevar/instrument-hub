#pragma once

#include <juce_audio_basics/juce_audio_basics.h>

#include <atomic>
#include <cstdint>
#include <memory>

namespace AudioEngine {

class ArrangementMix final {
public:
    static constexpr float defaultFadeMilliseconds = 3.0f;
    static constexpr int maximumTrackSlots = 64;

    ArrangementMix() = default;

    void prepare(double sampleRate, int maximumBlockSize, int numChannels, int numSlots,
                 float fadeMilliseconds);

    void releaseResources();

    void reset() noexcept;

    void setActive(bool active) noexcept;
    bool isActive() const noexcept;

    void setTrackMask(std::uint64_t mask) noexcept;
    std::uint64_t getTrackMask() const noexcept;

    void setReadyMask(std::uint64_t mask) noexcept;
    std::uint64_t getReadyMask() const noexcept;

    bool isSlotProcessing(int slot) const noexcept;
    bool isSlotActive(int slot) const noexcept;

    float getPhase() const noexcept;

    void beginBlock(int numSamples) noexcept;
    bool shouldRenderArrangement() const noexcept;
    bool shouldRenderStage() const noexcept;

    void addSlotOutput(int slot, const juce::AudioBuffer<float>& slotOutput,
                       int numSamples) noexcept;

    const juce::AudioBuffer<float>* mix(const juce::AudioBuffer<float>* stageOutput,
                                        int numSamples) noexcept;

private:
    juce::AudioBuffer<float> arrangementBuffer;
    juce::AudioBuffer<float> combinedBuffer;
    std::unique_ptr<std::atomic<bool>[]> slotProcessing;
    std::atomic<bool> active{false};
    std::atomic<std::uint64_t> trackMask{0};
    std::atomic<std::uint64_t> readyMask{0};
    std::atomic<float> publishedPhase{0.0f};

    double sampleRate = 48000.0;
    int maximumBlockSize = 0;
    int numChannels = 0;
    int numSlots = 0;
    int slotCapacity = 0;
    float fadeStep = 1.0f;
    float phase = 0.0f;
    bool renderArrangement = false;
    bool renderStage = true;

    JUCE_DECLARE_NON_COPYABLE_WITH_LEAK_DETECTOR(ArrangementMix)
};

}  // namespace AudioEngine
