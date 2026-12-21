#include "ArrangementMidiScheduler.h"

#include <algorithm>
#include <cmath>

namespace AudioEngine {

namespace {
constexpr std::uint8_t noteOffStatus = 0x80;
constexpr std::uint8_t noteOnStatus = 0x90;
constexpr std::uint8_t controllerStatus = 0xB0;
constexpr int sustainController = 64;

std::uint8_t channelByte(std::uint8_t base, std::uint8_t channel) noexcept {
    const auto clamped = static_cast<std::uint8_t>(std::clamp<int>(channel, 1, 16));
    return static_cast<std::uint8_t>(base | (clamped - 1));
}
}  // namespace

ArrangementMidiScheduler::ArrangementMidiScheduler() = default;
ArrangementMidiScheduler::~ArrangementMidiScheduler() = default;

void ArrangementMidiScheduler::prepare(int numSlots, double newSampleRate) {
    sampleRate = newSampleRate > 0.0 ? newSampleRate : 48000.0;
    const int nextSlots = std::clamp(numSlots, 0, maximumSlots);

    if (nextSlots != slotCount || tracks == nullptr) {
        slotCount = nextSlots;
        tracks = std::make_unique<TrackState[]>(static_cast<std::size_t>(std::max(1, slotCount)));
        sounding =
            std::make_unique<std::atomic<bool>[]>(static_cast<std::size_t>(std::max(1, slotCount)));
    }

    if (scratch == nullptr) scratch = std::make_unique<ScratchEvent[]>(maximumScratchEvents);

    for (auto& count : debugNoteOns) count.store(0, std::memory_order_relaxed);
    reset();
}

void ArrangementMidiScheduler::reset() noexcept {
    snapshot = nullptr;
    arrangementActive = false;
    segmentCount = 0;
    transportWasRunning = false;
    arrangementWasActive = false;
    expectedEndTick = 0.0;
    ticksPerSample = 0.0;
    scratchCount = 0;
    blockAdded = 0;

    if (tracks != nullptr)
        for (int slot = 0; slot < slotCount; ++slot)
            tracks[static_cast<std::size_t>(slot)] = TrackState{};

    if (sounding != nullptr)
        for (int slot = 0; slot < slotCount; ++slot)
            sounding[static_cast<std::size_t>(slot)].store(false, std::memory_order_relaxed);
}

void ArrangementMidiScheduler::beginBlock(const Transport::BlockTimeline& timeline,
                                          const ihub::arrangement::PlaybackSnapshot* newSnapshot,
                                          bool active, std::uint64_t readyMask) noexcept {
    snapshot = newSnapshot;
    arrangementActive = active;
    segmentCount = 0;
    ticksPerSample = timeline.ticksPerSample;

    if (sounding != nullptr)
        for (int slot = 0; slot < slotCount; ++slot)
            sounding[static_cast<std::size_t>(slot)].store(false, std::memory_order_relaxed);

    const bool timelinePlaying = timeline.segmentCount > 0;

    if (timelinePlaying) {
        const auto& first = timeline.segments[0];
        const bool continuity = transportWasRunning && arrangementWasActive &&
                                std::abs(first.startTick - expectedEndTick) <= discontinuityTicks;

        const int count =
            std::min(timeline.segmentCount, Transport::BlockTimeline::maximumSegments);

        for (int index = 0; index < count; ++index) {
            const auto& source = timeline.segments[index];
            auto& segment = segments[segmentCount++];
            segment.startSample = source.startSample;
            segment.endSample = source.endSample;
            segment.startTick = source.startTick;
            segment.endTick =
                source.startTick + static_cast<double>(source.endSample - source.startSample) *
                                       timeline.ticksPerSample;
            segment.chase = arrangementActive && (index > 0 || !continuity);
        }

        if (segmentCount > 0) {
            expectedEndTick = segments[segmentCount - 1].endTick;
            transportWasRunning = true;
        }
    } else {
        transportWasRunning = false;
        expectedEndTick = 0.0;
    }

    arrangementWasActive = arrangementActive;

    if (tracks != nullptr) {
        for (int slot = 0; slot < slotCount; ++slot) {
            const bool ready = slot < maximumSlots &&
                               (readyMask & (std::uint64_t{1} << static_cast<unsigned>(slot))) != 0;

            if (!ready) {
                auto& state = tracks[static_cast<std::size_t>(slot)];

                if (state.wasAudible) {
                    state.wasAudible = false;
                    state.forceRelease = true;
                }
            }
        }
    }
}

void ArrangementMidiScheduler::fillTrackMidi(int slot, int numSamples,
                                             juce::MidiBuffer& destination,
                                             bool trackAudible) noexcept {
    if (tracks == nullptr || scratch == nullptr || slot < 0 || slot >= slotCount) return;

    TrackState& state = tracks[static_cast<std::size_t>(slot)];
    blockAdded = 0;

    const auto* track = snapshot != nullptr && slot < static_cast<int>(snapshot->tracks.size())
                            ? &snapshot->tracks[static_cast<std::size_t>(slot)]
                            : nullptr;

    if (track == nullptr) {
        releaseAllNotes(state, destination, 0, numSamples);
        state.hasSnapshot = false;
        state.wasAudible = false;
        state.forceRelease = false;
        return;
    }

    bool forceChase = false;

    if (!state.hasSnapshot) {
        state.hasSnapshot = true;
        state.contentHash = track->contentHash;
    } else if (state.contentHash != track->contentHash) {
        state.contentHash = track->contentHash;
        releaseAllNotes(state, destination, 0, numSamples);
        state.forceRelease = false;
        forceChase = true;
    }

    if (state.forceRelease) {
        state.forceRelease = false;
        releaseAllNotes(state, destination, 0, numSamples);
        forceChase = true;
    }

    const bool wasAudible = state.wasAudible;

    if (wasAudible && !trackAudible) releaseAllNotes(state, destination, 0, numSamples);

    if (!trackAudible) {
        state.wasAudible = false;
        return;
    }

    if (!wasAudible) {
        state.wasAudible = true;
        forceChase = true;
    }

    if (!arrangementActive || segmentCount <= 0 || ticksPerSample <= 0.0) {
        releaseAllNotes(state, destination, 0, numSamples);
        return;
    }

    int emittedNoteOns = 0;

    for (int index = 0; index < segmentCount; ++index) {
        scratchCount = 0;
        scratchSequence = 0;

        const auto& segment = segments[index];
        const bool chase = segment.chase || (index == 0 && forceChase);

        if (chase) {
            ScratchEvent release;
            release.sampleOffset = segment.startSample;
            release.priority = 0;
            release.type = releaseAll;
            pushScratch(release);
            gatherChase(*track, segment, index);
        }

        gatherSegmentEvents(*track, segment);

        std::sort(scratch.get(), scratch.get() + scratchCount,
                  [](const ScratchEvent& left, const ScratchEvent& right) {
                      if (left.sampleOffset != right.sampleOffset)
                          return left.sampleOffset < right.sampleOffset;
                      if (left.priority != right.priority) return left.priority < right.priority;
                      return left.sequence < right.sequence;
                  });

        applySegment(*track, state, destination, numSamples, emittedNoteOns);
    }

    if (sounding != nullptr)
        sounding[static_cast<std::size_t>(slot)].store(emittedNoteOns > 0 || state.heldCount > 0,
                                                       std::memory_order_relaxed);

    if (slot < maximumSlots && emittedNoteOns > 0)
        debugNoteOns[static_cast<std::size_t>(slot)].fetch_add(
            static_cast<std::uint64_t>(emittedNoteOns), std::memory_order_relaxed);
}

bool ArrangementMidiScheduler::isTrackSounding(int slot) const noexcept {
    if (sounding == nullptr || slot < 0 || slot >= slotCount) return false;

    return sounding[static_cast<std::size_t>(slot)].load(std::memory_order_relaxed);
}

std::uint64_t ArrangementMidiScheduler::getDebugNoteOnCount(int slot) const noexcept {
    if (slot < 0 || slot >= maximumSlots) return 0;
    return debugNoteOns[static_cast<std::size_t>(slot)].load(std::memory_order_relaxed);
}

void ArrangementMidiScheduler::releaseAllNotes(TrackState& state, juce::MidiBuffer& destination,
                                               int offset, int numSamples) noexcept {
    for (int channel = 0; channel < 16; ++channel) {
        const auto bit = static_cast<std::uint16_t>(1u << channel);

        if ((state.sustainMask & bit) == 0) continue;

        const std::uint8_t bytes[3]{
            channelByte(controllerStatus, static_cast<std::uint8_t>(channel + 1)),
            static_cast<std::uint8_t>(sustainController), 0};
        emitMidi(destination, bytes, 3, offset, numSamples);
    }

    state.sustainMask = 0;

    for (int index = 0; index < state.heldCount; ++index) {
        const auto& held = state.held[index];
        const std::uint8_t bytes[3]{channelByte(noteOffStatus, held.channel), held.pitch, 0};
        emitMidi(destination, bytes, 3, offset, numSamples);
    }

    state.heldCount = 0;
}

void ArrangementMidiScheduler::releaseClipNotes(TrackState& state,
                                                const ihub::arrangement::PlaybackClip& clip,
                                                std::uint16_t clipIndex,
                                                juce::MidiBuffer& destination, int offset,
                                                int numSamples) noexcept {
    for (int channel = 0; channel < 16; ++channel) {
        const auto bit = static_cast<std::uint16_t>(1u << channel);

        if ((clip.sustainChannels & bit) == 0 || (state.sustainMask & bit) == 0) continue;

        const std::uint8_t bytes[3]{
            channelByte(controllerStatus, static_cast<std::uint8_t>(channel + 1)),
            static_cast<std::uint8_t>(sustainController), 0};
        emitMidi(destination, bytes, 3, offset, numSamples);
        state.sustainMask &= static_cast<std::uint16_t>(~bit);
    }

    for (int index = state.heldCount; index-- > 0;) {
        if (state.held[index].clipIndex != clipIndex) continue;

        const auto& held = state.held[index];
        const std::uint8_t bytes[3]{channelByte(noteOffStatus, held.channel), held.pitch, 0};
        emitMidi(destination, bytes, 3, offset, numSamples);
        state.held[index] = state.held[--state.heldCount];
    }
}

void ArrangementMidiScheduler::pushScratch(const ScratchEvent& event) noexcept {
    if (scratchCount >= maximumScratchEvents) return;

    auto& destination = scratch[static_cast<std::size_t>(scratchCount++)];
    destination = event;
    destination.sequence = scratchSequence++;
}

void ArrangementMidiScheduler::emitMidi(juce::MidiBuffer& destination, const std::uint8_t* bytes,
                                        int numBytes, int sampleOffset, int numSamples) noexcept {
    if (bytes == nullptr || numBytes <= 0 || numSamples <= 0) return;
    if (blockAdded >= maximumEventsPerBlock) return;

    const int offset = std::clamp(sampleOffset, 0, numSamples - 1);

    if (destination.addEvent(bytes, numBytes, offset)) ++blockAdded;
}

void ArrangementMidiScheduler::applySegment(const ihub::arrangement::PlaybackTrack& track,
                                            TrackState& state, juce::MidiBuffer& destination,
                                            int numSamples, int& emittedNoteOns) noexcept {
    for (int index = 0; index < scratchCount; ++index) {
        const auto& event = scratch[static_cast<std::size_t>(index)];

        switch (event.type) {
            case releaseAll:
                releaseAllNotes(state, destination, event.sampleOffset, numSamples);
                break;

            case releaseClip:
                if (event.clipIndex < track.clips.size())
                    releaseClipNotes(state, track.clips[event.clipIndex], event.clipIndex,
                                     destination, event.sampleOffset, numSamples);
                break;

            case sustain: {
                for (int channel = 0; channel < 16; ++channel) {
                    const auto bit = static_cast<std::uint16_t>(1u << channel);

                    if ((event.sustainMask & bit) == 0) continue;

                    const std::uint8_t bytes[3]{
                        channelByte(controllerStatus, static_cast<std::uint8_t>(channel + 1)),
                        static_cast<std::uint8_t>(sustainController), event.value};
                    emitMidi(destination, bytes, 3, event.sampleOffset, numSamples);

                    if (event.value >= 64)
                        state.sustainMask |= bit;
                    else
                        state.sustainMask &= static_cast<std::uint16_t>(~bit);
                }
                break;
            }

            case noteOffEvent: {
                int heldIndex = -1;

                for (int held = 0; held < state.heldCount; ++held) {
                    if (state.held[held].tag == event.tag) {
                        heldIndex = held;
                        break;
                    }
                }

                if (heldIndex < 0) break;

                const auto held = state.held[heldIndex];
                state.held[heldIndex] = state.held[--state.heldCount];

                bool samePitchHeld = false;

                for (int index = 0; index < state.heldCount; ++index) {
                    if (state.held[index].channel == held.channel &&
                        state.held[index].pitch == held.pitch) {
                        samePitchHeld = true;
                        break;
                    }
                }

                if (samePitchHeld) break;

                const std::uint8_t bytes[3]{channelByte(noteOffStatus, held.channel), held.pitch,
                                            0};
                emitMidi(destination, bytes, 3, event.sampleOffset, numSamples);
                break;
            }

            case noteOnEvent: {
                for (int held = 0; held < state.heldCount; ++held) {
                    if (state.held[held].channel != event.channel ||
                        state.held[held].pitch != event.pitch)
                        continue;

                    const std::uint8_t off[3]{channelByte(noteOffStatus, event.channel),
                                              event.pitch, 0};
                    emitMidi(destination, off, 3, event.sampleOffset, numSamples);
                    state.held[held] = state.held[--state.heldCount];
                    break;
                }

                const std::uint8_t bytes[3]{channelByte(noteOnStatus, event.channel), event.pitch,
                                            event.value};
                emitMidi(destination, bytes, 3, event.sampleOffset, numSamples);

                if (state.heldCount < maximumHeldNotes) {
                    auto& held = state.held[state.heldCount++];
                    held.tag = event.tag;
                    held.clipIndex = event.clipIndex;
                    held.channel = event.channel;
                    held.pitch = event.pitch;
                }

                ++emittedNoteOns;
                break;
            }

            default:
                break;
        }
    }
}

}  // namespace AudioEngine
