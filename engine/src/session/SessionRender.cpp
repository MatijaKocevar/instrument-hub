#include "Session.h"

#include "audio/ArrangementMidiScheduler.h"
#include "audio/RtGuard.h"

#include <algorithm>

namespace ihub {

bool Session::pushMidi(const juce::MidiMessage& message) noexcept { return midi.push(message); }

bool Session::pushMidi(std::string_view sourceId, const juce::MidiMessage& message) noexcept {
    return midi.push(sourceId, message);
}

void Session::renderArrangementBlock(int numSamples, std::uint64_t blockId,
                                     const arrangement::PlaybackSnapshot* playback) noexcept {
    const std::uint64_t mask = arrangementMix->getTrackMask() & arrangementMix->getReadyMask();

    if (mask == 0) return;

    const int slotCount =
        juce::jmin(engine->getNumSlots(), static_cast<int>(arrangementMidiBuffers.size()));
    const auto audioCaptureMask = recordingAudioCaptureActive.load(std::memory_order_acquire)
                                      ? recordingAudioCaptureMask.load(std::memory_order_acquire)
                                      : std::uint64_t{0};
    const auto monitorMask = arrangementMonitorMask.load(std::memory_order_acquire);

    for (int slot = 0; slot < slotCount; ++slot) {
        const auto bit = std::uint64_t{1} << static_cast<unsigned>(slot);

        if ((mask & bit) == 0) continue;

        auto& trackMidi = arrangementMidiBuffers[static_cast<std::size_t>(slot)];
        trackMidi.clear();

        auto& slotObject = engine->getSlot(slot);
        const bool trackAudible = slotObject.getGain() > 0.0f;
        const bool clipAudible = trackAudible && (audioCaptureMask & bit) == 0;
        arrangementScheduler.fillTrackMidi(slot, numSamples, trackMidi, clipAudible);

        if (slot < static_cast<int>(audioClipReaders.size()) &&
            audioClipReaders[static_cast<std::size_t>(slot)] != nullptr) {
            audioClipReaders[static_cast<std::size_t>(slot)]->beginBlock(
                transportControl.getTransport().getBlockTimeline(), playback,
                arrangementActiveFlag.load(std::memory_order_acquire), mask,
                slotObject.isClipPlaybackMuted() || !clipAudible);
        }

        if ((monitorMask & bit) != 0 && slot < static_cast<int>(liveMidiBuffers.size()))
            for (const auto metadata : liveMidiBuffers[static_cast<std::size_t>(slot)])
                trackMidi.addEvent(metadata.data, metadata.numBytes, metadata.samplePosition);

        if (slotObject.processUnfadedInBlock(numSamples, trackMidi, blockId)) {
            capturePluginOutputMidi(slot, trackMidi, numSamples);

            if ((audioCaptureMask & bit) != 0)
                captureAudioForRecording(slot, slotObject, numSamples);

            arrangementMix->addSlotOutput(slot, slotObject.getOutputBuffer(), numSamples);
        }
    }
}

void Session::renderInternal(int numSamples, juce::MidiBuffer& midiBuffer) noexcept {
    const int samples = juce::jmin(numSamples, maximumBlockSize);

    if (samples <= 0 || engine == nullptr || switcher == nullptr || arrangementMix == nullptr)
        return;

    midi.drainTagged(liveMidiEvents, &midiBuffer);
    routeLiveMidi();

    auto& bus = engine->getBus();

    bus.beginBlock(samples);

    const auto blockId = ++renderBlockCounter;

    arrangementMix->beginBlock(samples);
    transportControl.process(samples);
    captureRoutedMidiForRecording(samples);

    const auto* playback = arrangementPlayback.acquireForAudio();
    const auto readyMask = arrangementMix->getTrackMask() & arrangementMix->getReadyMask();
    arrangementScheduler.beginBlock(transportControl.getTransport().getBlockTimeline(), playback,
                                    arrangementActiveFlag.load(std::memory_order_acquire),
                                    readyMask);

    if (arrangementMix->shouldRenderArrangement())
        renderArrangementBlock(samples, blockId, playback);

    const juce::AudioBuffer<float>* stageOutput = nullptr;

    if (arrangementMix->shouldRenderStage())
        if (switcher->process(samples, liveMidiBuffers, blockId))
            stageOutput = &switcher->getOutputBuffer();

    if (const auto* mixed = arrangementMix->mix(stageOutput, samples); mixed != nullptr)
        bus.add(*mixed, samples);

    bus.finish(renderBuffer, samples);

    transportControl.mixMetronome(renderBuffer, samples);

    meters.update(*engine, *switcher, *arrangementMix, renderBuffer, samples);

    fxChain.noteBlockRendered();
    renderBlockEpoch.fetch_add(1, std::memory_order_relaxed);
}

void Session::render(juce::AudioBuffer<float>& output, juce::MidiBuffer& midiBuffer,
                     int numSamples) noexcept {
    const AudioEngine::RtGuard::Scope rtScope;

    if (!prepared || engine == nullptr || numSamples <= 0) {
        output.clear();
        return;
    }

    const int samples = juce::jmin(numSamples, maximumBlockSize);
    renderInternal(samples, midiBuffer);

    const int copyChannels = juce::jmin(numChannels, output.getNumChannels());

    for (int channel = 0; channel < copyChannels; ++channel)
        output.copyFrom(channel, 0, renderBuffer, channel, 0, samples);

    for (int channel = copyChannels; channel < output.getNumChannels(); ++channel)
        output.clear(channel, 0, numSamples);

    if (numSamples > samples)
        for (int channel = 0; channel < copyChannels; ++channel)
            output.clear(channel, samples, numSamples - samples);
}

void Session::copyToOutput(float* const* outputChannelData, int numOutputChannels,
                           int numSamples) noexcept {
    const int copyChannels = juce::jmin(numChannels, numOutputChannels);

    for (int channel = 0; channel < copyChannels; ++channel)
        if (outputChannelData[channel] != nullptr)
            juce::FloatVectorOperations::copy(outputChannelData[channel],
                                              renderBuffer.getReadPointer(channel), numSamples);

    for (int channel = copyChannels; channel < numOutputChannels; ++channel)
        if (outputChannelData[channel] != nullptr)
            juce::FloatVectorOperations::clear(outputChannelData[channel], numSamples);
}

void Session::audioDeviceAboutToStart(juce::AudioIODevice* device) {
    if (device == nullptr || engine == nullptr) return;

    const double deviceSampleRate = device->getCurrentSampleRate();
    const int deviceBlockSize = device->getCurrentBufferSizeSamples();

    if (deviceSampleRate <= 0.0 || deviceBlockSize <= 0) return;

    const bool needsPrepare = !prepared || std::abs(deviceSampleRate - sampleRate) > 0.5 ||
                              deviceBlockSize > maximumBlockSize;

    if (needsPrepare) {
        prepare(deviceSampleRate, juce::jmax(deviceBlockSize, maximumBlockSize), numChannels);
    } else {
        engine->getTimingMonitor().prepare(deviceSampleRate, deviceBlockSize);
    }
}

void Session::audioDeviceStopped() {}

void Session::audioDeviceIOCallbackWithContext(const float* const* inputChannelData,
                                               int numInputChannels,
                                               float* const* outputChannelData,
                                               int numOutputChannels, int numSamples,
                                               const juce::AudioIODeviceCallbackContext&) {
    const AudioEngine::RtGuard::Scope rtScope;

    if (engine == nullptr) {
        if (outputChannelData != nullptr)
            for (int channel = 0; channel < numOutputChannels; ++channel)
                if (outputChannelData[channel] != nullptr)
                    juce::FloatVectorOperations::clear(outputChannelData[channel], numSamples);

        return;
    }

    const auto timingToken = engine->getTimingMonitor().beginCallback();

    if (outputChannelData == nullptr || !prepared) {
        for (int channel = 0; channel < numOutputChannels; ++channel)
            if (outputChannelData[channel] != nullptr)
                juce::FloatVectorOperations::clear(outputChannelData[channel], numSamples);

        engine->getTimingMonitor().endCallback(timingToken, 0);
        return;
    }

    const int samples = juce::jmin(numSamples, maximumBlockSize);

    const bool probeStarted = latencyProbeRequested.exchange(false, std::memory_order_acq_rel);

    if (probeStarted) {
        const bool canProbe = inputChannelData != nullptr && inputChannelData[0] != nullptr &&
                              numInputChannels > 0 &&
                              latencyProbeInput.size() >= latencyProbeCaptureSamples;

        latencyProbePosition.store(0, std::memory_order_relaxed);
        latencyProbeInputChannels.store(
            inputChannelData != nullptr && inputChannelData[0] != nullptr ? numInputChannels : 0,
            std::memory_order_relaxed);
        latencyProbeActive.store(canProbe, std::memory_order_release);
        latencyProbeEmit.store(canProbe, std::memory_order_relaxed);
        latencyProbeComplete.store(!canProbe, std::memory_order_release);
    }

    if (latencyProbeActive.load(std::memory_order_acquire)) {
        const int position = latencyProbePosition.load(std::memory_order_relaxed);
        const int remaining = latencyProbeCaptureSamples - position;
        const int copySamples = juce::jmin(samples, remaining);

        if (copySamples > 0 && inputChannelData != nullptr && inputChannelData[0] != nullptr) {
            juce::FloatVectorOperations::copy(latencyProbeInput.data() + position,
                                              inputChannelData[0], copySamples);
            latencyProbePosition.store(position + copySamples, std::memory_order_relaxed);
        }

        if (position + copySamples >= latencyProbeCaptureSamples) {
            latencyProbeActive.store(false, std::memory_order_release);
            latencyProbeComplete.store(true, std::memory_order_release);
        }
    }

    for (int slot = 0; slot < engine->getNumSlots(); ++slot)
        engine->getSlot(slot).feedDeviceInput(inputChannelData, numInputChannels);

    auto& blockMidi = midi.block();
    blockMidi.clear();
    renderInternal(samples, blockMidi);
    copyToOutput(outputChannelData, numOutputChannels, samples);

    if (numSamples > samples)
        for (int channel = 0; channel < numOutputChannels; ++channel)
            if (outputChannelData[channel] != nullptr)
                juce::FloatVectorOperations::clear(outputChannelData[channel] + samples,
                                                   numSamples - samples);

    if (latencyProbeEmit.exchange(false, std::memory_order_acq_rel) &&
        outputChannelData != nullptr && numOutputChannels > 0 && outputChannelData[0] != nullptr)
        outputChannelData[0][0] = juce::jlimit(-1.0f, 1.0f, outputChannelData[0][0] + 0.25f);

    engine->getTimingMonitor().endCallback(timingToken, samples);
}

}  // namespace ihub
