#include "Session.h"

#include <algorithm>
#include <cmath>
#include <cstdint>

namespace ihub {

namespace {

std::uint64_t captureSlotBit(int slot) noexcept {
    if (slot < 0 || slot >= recording::maximumCaptureSlots) return 0;

    return std::uint64_t{1} << static_cast<unsigned>(slot);
}

}  // namespace

void Session::captureRoutedMidiForRecording(int numSamples) noexcept {
    (void)numSamples;

    if (!recordingCaptureActive.load(std::memory_order_acquire)) {
        recordingHasLastCaptureTick.store(false, std::memory_order_relaxed);
        return;
    }

    const auto mask = recordingCaptureMask.load(std::memory_order_acquire);

    if (mask == 0) return;

    const auto& transport = getTransport();
    const auto& timeline = transport.getBlockTimeline();

    if (!timeline.playing || timeline.segmentCount <= 0 || !(timeline.ticksPerSample > 0.0))
        return;

    const double ticksPerSample = timeline.ticksPerSample;
    const int latencySamples = recordingCaptureLatencySamples.load(std::memory_order_relaxed);
    const bool loopEnabled = transport.getLoop().enabled;
    const auto pushMarker = [this, mask](double tick) noexcept {
        recording::CaptureEvent marker;
        marker.tick = static_cast<std::int64_t>(std::llround(tick));
        marker.size = 0;

        for (int slot = 0; slot < recording::maximumCaptureSlots; ++slot) {
            if ((mask & captureSlotBit(slot)) != 0) (void)recordingCapture.push(slot, marker);
        }
    };

    const auto& firstSegment = timeline.segments[0];

    if (loopEnabled && recordingHasLastCaptureTick.load(std::memory_order_relaxed) &&
        firstSegment.startTick <
            static_cast<double>(recordingLastCaptureEndTick.load(std::memory_order_relaxed)) -
                1.0) {
        pushMarker(firstSegment.startTick);
    }

    const int slotLimit = juce::jmin(static_cast<int>(liveMidiBuffers.size()),
                                     engine != nullptr ? engine->getNumSlots() : 0);

    for (int slot = 0; slot < slotLimit; ++slot) {
        if ((mask & captureSlotBit(slot)) == 0) continue;

        const auto& buffer = liveMidiBuffers[static_cast<std::size_t>(slot)];

        for (const auto metadata : buffer) {
            if (metadata.data == nullptr || metadata.numBytes < 3 || metadata.numBytes > 3)
                continue;

            const auto* raw = metadata.data;
            const auto status = raw[0] & 0xF0;
            const bool noteEvent = status == 0x80 || status == 0x90;
            const bool sustainEvent = status == 0xB0 && raw[1] == 64;

            if (!noteEvent && !sustainEvent) continue;

            const int offset = metadata.samplePosition;
            const AudioEngine::Transport::BlockTimeline::Segment* segment = nullptr;

            for (int index = 0; index < timeline.segmentCount; ++index) {
                const auto& candidate = timeline.segments[index];

                if (offset >= candidate.startSample && offset < candidate.endSample) {
                    segment = &candidate;
                    break;
                }
            }

            if (segment == nullptr) continue;

            double tick = segment->startTick +
                          static_cast<double>(offset - segment->startSample) * ticksPerSample;
            tick -= static_cast<double>(latencySamples) * ticksPerSample;

            if (tick < 0.0) tick = 0.0;
            if (tick > static_cast<double>(arrangement::maxTimelineTicks)) continue;

            recording::CaptureEvent event;
            event.tick = static_cast<std::int64_t>(std::llround(tick));
            event.size = 3;
            event.data = {raw[0], raw[1], raw[2]};
            (void)recordingCapture.push(slot, event);
        }
    }

    if (loopEnabled && timeline.segmentCount > 1) {
        for (int index = 1; index < timeline.segmentCount; ++index)
            pushMarker(timeline.segments[index].startTick);
    }

    const auto& lastSegment = timeline.segments[timeline.segmentCount - 1];
    const double endTick =
        lastSegment.startTick +
        static_cast<double>(lastSegment.endSample - lastSegment.startSample) * ticksPerSample;
    recordingLastCaptureEndTick.store(static_cast<std::int64_t>(std::llround(endTick)),
                                      std::memory_order_relaxed);
    recordingHasLastCaptureTick.store(true, std::memory_order_relaxed);
}

}  // namespace ihub
