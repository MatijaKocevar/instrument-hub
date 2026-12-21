#include "RecordingRecorder.h"

#include <algorithm>
#include <cstdlib>

namespace ihub::recording {

namespace {

std::int64_t clampTick(std::int64_t value, std::int64_t minimum, std::int64_t maximum) {
    if (maximum < minimum) return minimum;

    return std::clamp(value, minimum, maximum);
}

bool isNoteOn(std::uint8_t status, std::uint8_t data2) noexcept {
    return (status & 0xF0) == 0x90 && data2 > 0;
}

bool isNoteOff(std::uint8_t status, std::uint8_t data2) noexcept {
    const auto kind = status & 0xF0;
    return kind == 0x80 || (kind == 0x90 && data2 == 0);
}

bool isSustain(std::uint8_t status, std::uint8_t data1) noexcept {
    return (status & 0xF0) == 0xB0 && data1 == 64;
}

}  // namespace

void Recorder::reset() noexcept {
    setup = {};
    tracks.clear();
    finalized.clear();
    slotToTrack.fill(-1);
    begun = false;
    finished = false;
}

std::int64_t Recorder::loopLengthTicks() const noexcept {
    if (!setup.loopEnabled || setup.loopEndTick <= setup.loopStartTick) return 0;

    return setup.loopEndTick - setup.loopStartTick;
}

std::int64_t Recorder::clipOriginTick() const noexcept {
    return setup.loopEnabled && loopLengthTicks() > 0 ? setup.loopStartTick : setup.startTick;
}

void Recorder::begin(const RecorderSetup& newSetup, std::vector<RecorderTrack> newTracks) {
    reset();
    setup = newSetup;
    tracks.reserve(newTracks.size());

    for (auto& item : newTracks) {
        TrackState state;
        state.trackId = std::move(item.trackId);
        state.slot = item.slot;
        state.overdub = item.overdub;
        state.clip.trackId = state.trackId;
        state.clip.name = "Take 1";
        state.clip.colour = arrangement::defaultClipColour;

        if (state.slot >= 0 && state.slot < maximumCaptureSlots)
            slotToTrack[static_cast<std::size_t>(state.slot)] =
                static_cast<int>(tracks.size());

        tracks.push_back(std::move(state));
    }

    begun = true;
}

void Recorder::consume(int slot, const CaptureEvent& event) {
    if (!begun || finished || slot < 0 || slot >= maximumCaptureSlots) return;

    const auto index = slotToTrack[static_cast<std::size_t>(slot)];

    if (index < 0 || index >= static_cast<int>(tracks.size())) return;

    auto& track = tracks[static_cast<std::size_t>(index)];

    if (event.size == 0) {
        if (setup.loopEnabled) handleLoopWrap(track);
        return;
    }

    processEvent(track, event);
}

void Recorder::setDroppedEvents(int slot, std::uint64_t dropped) {
    if (!begun || slot < 0 || slot >= maximumCaptureSlots) return;

    const auto index = slotToTrack[static_cast<std::size_t>(slot)];

    if (index < 0 || index >= static_cast<int>(tracks.size())) return;

    tracks[static_cast<std::size_t>(index)].droppedEvents = dropped;
}

void Recorder::handleLoopWrap(TrackState& track) {
    const auto length = loopLengthTicks();

    if (length <= 0) return;

    if (!track.overdub) {
        track.clip.notes.clear();
        track.clip.sustain.clear();
        track.open.clear();
        track.sustainDown = false;
        track.hasLastTick = false;
        return;
    }

    closeAllOpen(track, length, length);
    track.hasLastTick = false;
}

void Recorder::closeOpenAt(TrackState& track, int channel, int pitch, std::int64_t localTick,
                           std::int64_t clipLength) {
    for (std::size_t index = 0; index < track.open.size(); ++index) {
        const auto& open = track.open[index];

        if (open.channel != channel || open.pitch != pitch) continue;

        const auto start = clampTick(open.startTick, 0, std::max<std::int64_t>(0, clipLength - 1));
        auto end = std::max<std::int64_t>(localTick, start + 1);
        end = std::min(end, clipLength);
        const auto duration = std::max<std::int64_t>(1, end - start);
        addClosedNote(track, open, duration);
        track.open.erase(track.open.begin() + static_cast<std::ptrdiff_t>(index));
        return;
    }
}

void Recorder::closeAllOpen(TrackState& track, std::int64_t endLocal, std::int64_t clipLength) {
    for (const auto& open : track.open) {
        const auto start = clampTick(open.startTick, 0, std::max<std::int64_t>(0, clipLength - 1));
        auto end = std::max<std::int64_t>(endLocal, start + 1);
        end = std::min(end, clipLength);
        const auto duration = std::max<std::int64_t>(1, end - start);
        addClosedNote(track, open, duration);
    }

    track.open.clear();

    if (track.sustainDown) {
        const auto tick = clipLength > 1 ? clipLength - 1 : 0;
        track.clip.sustain.push_back(arrangement::SustainEvent{tick, 0});
        track.sustainDown = false;
    }
}

void Recorder::addClosedNote(TrackState& track, const OpenNote& open, std::int64_t duration) {
    if (open.startTick < 0 || open.startTick >= arrangement::maxTimelineTicks) return;

    if (duration < 1) return;

    const auto duplicate = std::remove_if(
        track.clip.notes.begin(), track.clip.notes.end(), [&open](const auto& note) {
            return note.startTick == open.startTick && note.pitch == open.pitch &&
                   note.channel == open.channel;
        });
    track.clip.notes.erase(duplicate, track.clip.notes.end());

    arrangement::MidiNote note;
    note.id = "note-" + std::to_string(++track.noteSequence);
    note.startTick = open.startTick;
    note.durationTicks = duration;
    note.pitch = open.pitch;
    note.velocity = open.velocity;
    note.channel = open.channel;
    track.clip.notes.push_back(std::move(note));
    track.hasContent = true;
}

void Recorder::processEvent(TrackState& track, const CaptureEvent& event) {
    if (event.size < 3) return;

    const auto status = event.data[0];
    const auto data1 = static_cast<std::uint8_t>(event.data[1] & 0x7F);
    const auto data2 = static_cast<std::uint8_t>(event.data[2] & 0x7F);
    const int channel = static_cast<int>(status & 0x0F) + 1;
    const auto length = loopLengthTicks();

    std::int64_t localTick = 0;

    if (setup.loopEnabled && length > 0) {
        auto tick = event.tick;

        if (tick < setup.loopStartTick) tick = setup.loopStartTick;
        if (tick > setup.loopEndTick) tick = setup.loopEndTick;

        if (track.hasLastTick && tick < track.lastAbsoluteTick) handleLoopWrap(track);

        track.lastAbsoluteTick = tick;
        track.hasLastTick = true;
        localTick = clampTick(tick - setup.loopStartTick, 0, length - 1);
    } else {
        localTick = std::max<std::int64_t>(0, event.tick - setup.startTick);
    }

    if (localTick < 0) return;

    if (isNoteOn(status, data2)) {
        const auto clipLength = length > 0 ? length : localTick + 1;
        closeOpenAt(track, channel, data1, localTick, clipLength);
        track.open.push_back(OpenNote{channel, data1, data2, localTick});
        track.hasContent = true;
        return;
    }

    if (isNoteOff(status, data2)) {
        const auto clipLength = length > 0 ? length : localTick + 1;
        closeOpenAt(track, channel, data1, localTick, clipLength);
        return;
    }

    if (isSustain(status, data1)) {
        if (data2 < 64 && !track.sustainDown) return;

        auto tick = localTick;

        if (length > 0) tick = clampTick(tick, 0, length - 1);

        track.clip.sustain.push_back(arrangement::SustainEvent{tick, static_cast<int>(data2)});
        track.sustainDown = data2 >= 64;
        track.hasContent = true;
    }
}

void Recorder::finalizeTrack(TrackState& track, std::int64_t stopTick) {
    const auto length = loopLengthTicks();

    if (setup.loopEnabled && length > 0) {
        closeAllOpen(track, length, length);
        track.clip.startTick = setup.loopStartTick;
        track.clip.lengthTicks = length;
    } else {
        const auto endLocal =
            std::max<std::int64_t>(1, stopTick > setup.startTick ? stopTick - setup.startTick : 1);
        closeAllOpen(track, endLocal, endLocal);
        std::int64_t clipLength = endLocal;

        for (const auto& note : track.clip.notes)
            clipLength = std::max(clipLength, note.startTick + note.durationTicks);

        for (const auto& event : track.clip.sustain)
            clipLength = std::max(clipLength, event.tick + 1);

        track.clip.startTick = setup.startTick;
        track.clip.lengthTicks = std::max<std::int64_t>(1, clipLength);
    }

    const auto clipLength = track.clip.lengthTicks;

    for (auto& note : track.clip.notes) {
        note.startTick = clampTick(note.startTick, 0, std::max<std::int64_t>(0, clipLength - 1));
        note.durationTicks = std::max<std::int64_t>(
            1, std::min(note.durationTicks, clipLength - note.startTick));
    }

    for (auto& event : track.clip.sustain)
        event.tick = clampTick(event.tick, 0, std::max<std::int64_t>(0, clipLength - 1));

    std::stable_sort(track.clip.notes.begin(), track.clip.notes.end(),
                     [](const arrangement::MidiNote& left, const arrangement::MidiNote& right) {
                         if (left.startTick != right.startTick)
                             return left.startTick < right.startTick;
                         return left.pitch < right.pitch;
                     });
    std::stable_sort(track.clip.sustain.begin(), track.clip.sustain.end(),
                     [](const arrangement::SustainEvent& left,
                        const arrangement::SustainEvent& right) {
                         return left.tick < right.tick;
                     });

    track.finalized = true;
    track.hasContent = track.hasContent || !track.clip.notes.empty() || !track.clip.sustain.empty();

    if (track.hasContent) {
        auto clip = track.clip;
        clip.id = "take-" + std::to_string(track.slot);
        finalized.push_back(std::move(clip));
    }
}

void Recorder::finish(std::int64_t stopTick) {
    if (!begun || finished) return;

    for (auto& track : tracks) finalizeTrack(track, stopTick);

    finished = true;
}

arrangement::MidiClip Recorder::buildClip(const TrackState& track, std::int64_t currentTick,
                                          bool includeOpen) const {
    const auto length = loopLengthTicks();
    const bool looping = setup.loopEnabled && length > 0;
    const auto clipStart = clipOriginTick();

    std::int64_t clipLength = 1;

    if (looping) {
        clipLength = length;
    } else if (track.finalized) {
        clipLength = std::max<std::int64_t>(1, track.clip.lengthTicks);
    } else {
        clipLength = std::max<std::int64_t>(1, currentTick - clipStart);
    }

    arrangement::MidiClip clip;
    clip.id = "preview-" + std::to_string(track.slot);
    clip.trackId = track.trackId;
    clip.startTick = clipStart;
    clip.name = "Take 1";
    clip.colour = arrangement::defaultClipColour;
    clip.notes = track.clip.notes;
    clip.sustain = track.clip.sustain;

    for (auto& note : clip.notes) {
        if (looping) {
            note.startTick = clampTick(note.startTick, 0, length - 1);
            note.durationTicks =
                std::max<std::int64_t>(1, std::min(note.durationTicks, length - note.startTick));
        } else {
            if (note.startTick < 0) note.startTick = 0;
            note.durationTicks = std::max<std::int64_t>(1, note.durationTicks);
            clipLength = std::max(clipLength, note.startTick + note.durationTicks);
        }
    }

    for (auto& event : clip.sustain) {
        if (looping)
            event.tick = clampTick(event.tick, 0, length - 1);
        else if (event.tick < 0)
            event.tick = 0;

        if (!looping) clipLength = std::max(clipLength, event.tick + 1);
    }

    if (includeOpen) {
        const auto currentLocal = looping
                                      ? clampTick(currentTick - clipStart, 0, length)
                                      : std::max<std::int64_t>(0, currentTick - clipStart);

        for (std::size_t index = 0; index < track.open.size(); ++index) {
            const auto& open = track.open[index];
            auto start = open.startTick;

            if (looping)
                start = clampTick(start, 0, length - 1);
            else if (start < 0)
                start = 0;

            std::int64_t end = std::max<std::int64_t>(start + 1, currentLocal);

            if (looping) end = std::min(end, length);

            arrangement::MidiNote note;
            note.id = "pending-" + std::to_string(index);
            note.startTick = start;
            note.durationTicks = std::max<std::int64_t>(1, end - start);
            note.pitch = open.pitch;
            note.velocity = open.velocity;
            note.channel = open.channel;
            clip.notes.push_back(std::move(note));

            if (!looping) clipLength = std::max(clipLength, start + note.durationTicks);
        }
    }

    clip.lengthTicks = std::max<std::int64_t>(1, clipLength);

    std::stable_sort(clip.notes.begin(), clip.notes.end(),
                     [](const arrangement::MidiNote& left, const arrangement::MidiNote& right) {
                         if (left.startTick != right.startTick)
                             return left.startTick < right.startTick;
                         return left.pitch < right.pitch;
                     });
    std::stable_sort(clip.sustain.begin(), clip.sustain.end(),
                     [](const arrangement::SustainEvent& left,
                        const arrangement::SustainEvent& right) {
                         return left.tick < right.tick;
                     });
    return clip;
}

std::vector<TrackPreview> Recorder::previews(std::int64_t currentTick) const {
    std::vector<TrackPreview> result;
    result.reserve(tracks.size());

    for (const auto& track : tracks) {
        TrackPreview preview;
        preview.trackId = track.trackId;
        preview.slot = track.slot;
        preview.overdub = track.overdub;
        preview.clip = buildClip(track, currentTick, !track.finalized && !finished);
        preview.noteCount = preview.clip.notes.size();
        preview.sustainCount = preview.clip.sustain.size();
        preview.droppedEvents = track.droppedEvents;
        preview.overflow = track.droppedEvents > 0;
        preview.hasContent =
            track.hasContent || !preview.clip.notes.empty() || !preview.clip.sustain.empty();
        result.push_back(std::move(preview));
    }

    return result;
}

std::vector<arrangement::MidiClip> Recorder::finalClips() const { return finalized; }

}  // namespace ihub::recording
