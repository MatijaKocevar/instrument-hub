#include "ArrangementMidiScheduler.h"

#include <algorithm>
#include <cmath>

namespace AudioEngine {

int ArrangementMidiScheduler::tickToOffset(double tick,
                                           const BlockSegment& segment) const noexcept {
    const double delta = tick - segment.startTick;

    if (!(delta > 0.0) || !(ticksPerSample > 0.0)) return segment.startSample;

    const double samples = std::floor(delta / ticksPerSample + 1.0e-6);

    if (samples >= static_cast<double>(segment.endSample - segment.startSample))
        return segment.endSample;

    return segment.startSample + static_cast<int>(samples);
}

void ArrangementMidiScheduler::gatherChase(const ihub::arrangement::PlaybackTrack& track,
                                           const BlockSegment& segment, int segmentIndex) noexcept {
    (void)segmentIndex;
    const double position = segment.startTick;

    for (std::size_t clipIndex = 0; clipIndex < track.clips.size(); ++clipIndex) {
        const auto& clip = track.clips[clipIndex];
        const double clipStart = static_cast<double>(clip.startTick);
        const double clipEnd = clipStart + static_cast<double>(clip.lengthTicks);
        const double pattern = static_cast<double>(clip.patternLengthTicks);

        if (pattern <= 0.0 || clip.lengthTicks <= 0) continue;
        if (position < clipStart - jitterTicks || position >= clipEnd - jitterTicks) continue;

        const double local = std::max(0.0, position - clipStart);
        double cycle = std::floor(local / pattern);
        double localTick = local - cycle * pattern;

        if (localTick >= pattern - 1.0e-6) {
            localTick = 0.0;
            cycle += 1.0;
        }

        const double limit = localTick - jitterTicks;

        for (const auto& note : clip.notes) {
            const double start = static_cast<double>(note.startTick);

            if (start >= limit) break;
            if (static_cast<double>(note.endTick) <= localTick + jitterTicks) continue;

            ScratchEvent event;
            event.sampleOffset = segment.startSample;
            event.priority = 3;
            event.type = noteOnEvent;
            event.channel = note.channel;
            event.pitch = note.pitch;
            event.value = note.velocity;
            event.clipIndex = static_cast<std::uint16_t>(clipIndex);
            event.tag = note.tag;
            pushScratch(event);
        }

        if (clip.sustainChannels == 0) continue;

        bool found = false;
        int value = 0;

        auto it = std::lower_bound(clip.events.begin(), clip.events.end(), limit,
                                   [](const ihub::arrangement::PlaybackEvent& event, double tick) {
                                       return static_cast<double>(event.tick) < tick;
                                   });

        while (it != clip.events.begin()) {
            --it;

            if (it->kind == ihub::arrangement::PlaybackEventKind::sustain) {
                found = true;
                value = it->value;
                break;
            }
        }

        if (!found && cycle > 0.5) {
            auto reverse = clip.events.rbegin();

            while (reverse != clip.events.rend()) {
                if (reverse->kind == ihub::arrangement::PlaybackEventKind::sustain) {
                    found = true;
                    value = reverse->value;
                    break;
                }

                ++reverse;
            }
        }

        if (!found) continue;

        ScratchEvent event;
        event.sampleOffset = segment.startSample;
        event.priority = 1;
        event.type = sustain;
        event.value = static_cast<std::uint8_t>(value);
        event.sustainMask = clip.sustainChannels;
        event.clipIndex = static_cast<std::uint16_t>(clipIndex);
        pushScratch(event);
    }
}

void ArrangementMidiScheduler::gatherSegmentEvents(const ihub::arrangement::PlaybackTrack& track,
                                                   const BlockSegment& segment) noexcept {
    const double windowStart = segment.startTick;
    const double windowEnd = segment.endTick;

    for (std::size_t clipIndex = 0; clipIndex < track.clips.size(); ++clipIndex) {
        const auto& clip = track.clips[clipIndex];
        const double pattern = static_cast<double>(clip.patternLengthTicks);

        if (pattern <= 0.0 || clip.lengthTicks <= 0) continue;

        const double clipStart = static_cast<double>(clip.startTick);
        const double clipEnd = clipStart + static_cast<double>(clip.lengthTicks);

        if (clipEnd < windowStart - jitterTicks) continue;
        if (clipStart >= windowEnd - jitterTicks) continue;

        const std::int64_t totalCycles = (clip.lengthTicks - 1) / clip.patternLengthTicks + 1;
        const long long rawFirst =
            static_cast<long long>(std::floor((windowStart - clipStart) / pattern)) - 1;
        long long firstCycle = std::max<long long>(0, rawFirst);
        long long lastCycle =
            static_cast<long long>(std::floor((windowEnd - clipStart) / pattern)) + 1;
        lastCycle = std::min<long long>(lastCycle, totalCycles - 1);

        if (lastCycle - firstCycle > 1023) lastCycle = firstCycle + 1023;

        for (long long cycle = firstCycle; cycle <= lastCycle; ++cycle) {
            const std::int64_t cycleStart = clip.startTick + cycle * clip.patternLengthTicks;
            const std::int64_t cycleLength =
                std::min(clip.patternLengthTicks, clip.startTick + clip.lengthTicks - cycleStart);

            if (cycleLength <= 0) continue;

            const double localWindowStart = windowStart - static_cast<double>(cycleStart);
            const double localWindowEnd = windowEnd - static_cast<double>(cycleStart);

            auto it = std::lower_bound(
                clip.events.begin(), clip.events.end(), localWindowStart - jitterTicks,
                [](const ihub::arrangement::PlaybackEvent& event, double tick) {
                    return static_cast<double>(event.tick) < tick;
                });

            for (; it != clip.events.end(); ++it) {
                const double localTick = static_cast<double>(it->tick);

                if (localTick >= localWindowEnd - jitterTicks) break;
                if (localTick > static_cast<double>(cycleLength) + jitterTicks) break;

                const double absoluteTick = static_cast<double>(cycleStart) + localTick;

                if (absoluteTick < windowStart - jitterTicks) continue;
                if (absoluteTick >= windowEnd - jitterTicks) continue;

                if (it->kind == ihub::arrangement::PlaybackEventKind::noteOff &&
                    std::abs(absoluteTick - clipEnd) <= jitterTicks)
                    continue;

                const int offset = tickToOffset(absoluteTick, segment);

                if (offset < segment.startSample || offset >= segment.endSample) continue;

                ScratchEvent event;
                event.sampleOffset = offset;
                event.clipIndex = static_cast<std::uint16_t>(clipIndex);
                event.channel = it->channel;
                event.pitch = it->pitch;
                event.tag = it->tag;

                if (it->kind == ihub::arrangement::PlaybackEventKind::sustain) {
                    event.priority = 1;
                    event.type = sustain;
                    event.value = it->value;
                    event.sustainMask = clip.sustainChannels;
                } else if (it->kind == ihub::arrangement::PlaybackEventKind::noteOff) {
                    event.priority = 2;
                    event.type = noteOffEvent;
                } else {
                    event.priority = 3;
                    event.type = noteOnEvent;
                    event.value = it->value;
                }

                pushScratch(event);
            }
        }

        if (clipEnd >= windowStart - jitterTicks && clipEnd < windowEnd - jitterTicks) {
            const int offset = tickToOffset(clipEnd, segment);

            if (offset >= segment.startSample && offset < segment.endSample) {
                ScratchEvent marker;
                marker.sampleOffset = offset;
                marker.priority = 0;
                marker.type = releaseClip;
                marker.clipIndex = static_cast<std::uint16_t>(clipIndex);
                pushScratch(marker);
            }
        }
    }
}

}  // namespace AudioEngine
