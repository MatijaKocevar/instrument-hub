#include "ArrangementMix.h"

#include <algorithm>
#include <cmath>

namespace AudioEngine {

namespace {
constexpr float minimumFadeMilliseconds = 0.5f;
}

void ArrangementMix::prepare(double newSampleRate, int newMaximumBlockSize, int newNumChannels,
                             int newNumSlots, float fadeMilliseconds) {
    jassert(newSampleRate > 0.0);
    jassert(newMaximumBlockSize > 0);
    jassert(newNumChannels > 0);

    sampleRate = juce::jmax(1.0, newSampleRate);
    maximumBlockSize = juce::jmax(1, newMaximumBlockSize);
    numChannels = juce::jmax(1, newNumChannels);
    numSlots = juce::jmax(0, newNumSlots);

    arrangementBuffer.setSize(numChannels, maximumBlockSize, false, true, true);
    arrangementBuffer.clear();
    combinedBuffer.setSize(numChannels, maximumBlockSize, false, true, true);
    combinedBuffer.clear();

    const int slotsToTrack = juce::jmax(1, numSlots);

    if (slotProcessing == nullptr || slotCapacity != slotsToTrack) {
        slotProcessing =
            std::make_unique<std::atomic<bool>[]>(static_cast<std::size_t>(slotsToTrack));
        slotCapacity = slotsToTrack;

        for (int slot = 0; slot < slotsToTrack; ++slot)
            slotProcessing[static_cast<std::size_t>(slot)].store(false, std::memory_order_relaxed);
    }

    const float fadeMs = juce::jmax(minimumFadeMilliseconds, fadeMilliseconds);
    const float fadeSamples = juce::jmax(1.0f, fadeMs * 0.001f * static_cast<float>(sampleRate));
    fadeStep = 1.0f / fadeSamples;

    phase = active.load(std::memory_order_acquire) ? 1.0f : 0.0f;
    publishedPhase.store(phase, std::memory_order_relaxed);
    renderStage = !active.load(std::memory_order_acquire);
    renderArrangement = active.load(std::memory_order_acquire);
}

void ArrangementMix::releaseResources() {
    arrangementBuffer.setSize(0, 0);
    combinedBuffer.setSize(0, 0);
    slotProcessing.reset();
    slotCapacity = 0;
    numSlots = 0;
}

void ArrangementMix::reset() noexcept {
    arrangementBuffer.clear();
    combinedBuffer.clear();

    if (slotProcessing != nullptr)
        for (int slot = 0; slot < numSlots; ++slot)
            slotProcessing[static_cast<std::size_t>(slot)].store(false, std::memory_order_relaxed);

    const bool isActive = active.load(std::memory_order_acquire);
    phase = isActive ? 1.0f : 0.0f;
    publishedPhase.store(phase, std::memory_order_relaxed);
    renderStage = !isActive;
    renderArrangement = isActive;
}

void ArrangementMix::setActive(bool newActive) noexcept {
    active.store(newActive, std::memory_order_release);
}

bool ArrangementMix::isActive() const noexcept { return active.load(std::memory_order_acquire); }

void ArrangementMix::setTrackMask(std::uint64_t mask) noexcept {
    trackMask.store(mask, std::memory_order_release);
}

std::uint64_t ArrangementMix::getTrackMask() const noexcept {
    return trackMask.load(std::memory_order_acquire);
}

void ArrangementMix::setReadyMask(std::uint64_t mask) noexcept {
    readyMask.store(mask, std::memory_order_release);
}

std::uint64_t ArrangementMix::getReadyMask() const noexcept {
    return readyMask.load(std::memory_order_acquire);
}

bool ArrangementMix::isSlotProcessing(int slot) const noexcept {
    if (slotProcessing == nullptr || slot < 0 || slot >= numSlots || slot >= maximumTrackSlots)
        return false;

    return slotProcessing[static_cast<std::size_t>(slot)].load(std::memory_order_relaxed);
}

bool ArrangementMix::isSlotActive(int slot) const noexcept {
    if (slot < 0 || slot >= maximumTrackSlots || !isActive()) return false;

    return (getTrackMask() & (std::uint64_t{1} << static_cast<unsigned>(slot))) != 0;
}

float ArrangementMix::getPhase() const noexcept {
    return publishedPhase.load(std::memory_order_relaxed);
}

void ArrangementMix::beginBlock(int numSamples) noexcept {
    const int samples = juce::jmin(numSamples, maximumBlockSize);

    if (samples > 0)
        for (int channel = 0; channel < numChannels; ++channel)
            arrangementBuffer.clear(channel, 0, samples);

    if (slotProcessing != nullptr)
        for (int slot = 0; slot < juce::jmax(1, numSlots); ++slot)
            slotProcessing[static_cast<std::size_t>(slot)].store(false, std::memory_order_relaxed);

    const bool isActive = active.load(std::memory_order_acquire);

    renderStage = phase < 1.0f || !isActive;
    renderArrangement = phase > 0.0f || isActive;
}

bool ArrangementMix::shouldRenderArrangement() const noexcept { return renderArrangement; }

bool ArrangementMix::shouldRenderStage() const noexcept { return renderStage; }

void ArrangementMix::addSlotOutput(int slot, const juce::AudioBuffer<float>& slotOutput,
                                   int numSamples) noexcept {
    if (slot < 0 || slot >= numSlots || slot >= maximumTrackSlots || slotProcessing == nullptr)
        return;

    slotProcessing[static_cast<std::size_t>(slot)].store(true, std::memory_order_relaxed);

    const int samples = juce::jmin(numSamples, maximumBlockSize, slotOutput.getNumSamples(),
                                   arrangementBuffer.getNumSamples());
    const int channels =
        juce::jmin(numChannels, slotOutput.getNumChannels(), arrangementBuffer.getNumChannels());

    if (samples <= 0 || channels <= 0) return;

    for (int channel = 0; channel < channels; ++channel)
        arrangementBuffer.addFrom(channel, 0, slotOutput, channel, 0, samples);
}

const juce::AudioBuffer<float>* ArrangementMix::mix(const juce::AudioBuffer<float>* stageOutput,
                                                    int numSamples) noexcept {
    const int samples = juce::jmin(numSamples, maximumBlockSize, arrangementBuffer.getNumSamples());

    if (samples <= 0) {
        publishedPhase.store(phase, std::memory_order_relaxed);
        return nullptr;
    }

    const bool isActive = active.load(std::memory_order_acquire);
    const float target = isActive ? 1.0f : 0.0f;

    if (!renderArrangement) {
        phase = 0.0f;
        publishedPhase.store(phase, std::memory_order_relaxed);
        return stageOutput;
    }

    if (!renderStage) {
        phase = 1.0f;
        publishedPhase.store(phase, std::memory_order_relaxed);
        return &arrangementBuffer;
    }

    const int combinedChannels = combinedBuffer.getNumChannels();
    const int stageChannels = stageOutput != nullptr ? stageOutput->getNumChannels() : 0;
    const int stageFrames = stageOutput != nullptr ? stageOutput->getNumSamples() : 0;
    const int arrangementChannels = arrangementBuffer.getNumChannels();

    float current = phase;

    for (int frame = 0; frame < samples; ++frame) {
        if (current < target)
            current = juce::jmin(target, current + fadeStep);
        else if (current > target)
            current = juce::jmax(target, current - fadeStep);

        const float arrangementGain = current;
        const float stageGain = 1.0f - current;

        for (int channel = 0; channel < combinedChannels; ++channel) {
            float value = 0.0f;

            if (stageOutput != nullptr && channel < stageChannels && frame < stageFrames)
                value += stageOutput->getReadPointer(channel)[frame] * stageGain;

            if (channel < arrangementChannels)
                value += arrangementBuffer.getReadPointer(channel)[frame] * arrangementGain;

            combinedBuffer.getWritePointer(channel)[frame] = value;
        }
    }

    phase = current;
    publishedPhase.store(phase, std::memory_order_relaxed);
    return &combinedBuffer;
}

}  // namespace AudioEngine
