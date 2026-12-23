#include "LiveRecordingFeed.h"

#include "Routes.h"

#include <httplib.h>
#include <juce_core/juce_core.h>

#include <algorithm>
#include <utility>
#include <vector>

namespace Api {

namespace {

juce::var makeObject() { return juce::var(new juce::DynamicObject()); }

juce::var noteToVar(const ihub::recording::LiveNote& note) {
    auto root = makeObject();
    auto* object = root.getDynamicObject();
    object->setProperty("id", juce::String(note.id));
    object->setProperty("startTick", static_cast<juce::int64>(note.startTick));
    object->setProperty("durationTicks", static_cast<juce::int64>(note.durationTicks));
    object->setProperty("pitch", note.pitch);
    object->setProperty("velocity", note.velocity);
    object->setProperty("channel", note.channel);
    return root;
}

void setBaseFrame(juce::DynamicObject& object, std::uint64_t sequence, const char* kind) {
    object.setProperty("type", "recording-live");
    object.setProperty("seq", static_cast<juce::int64>(sequence));
    object.setProperty("kind", juce::String(kind));
}

void setPreviewState(juce::DynamicObject& object, const ihub::recording::LivePreview& preview) {
    object.setProperty("active", preview.active);
    object.setProperty("state", juce::String(preview.state));
    object.setProperty("recording", preview.recording);
    object.setProperty("countingIn", preview.countingIn);
    object.setProperty("finalizing", preview.finalizing);
    object.setProperty("loopEnabled", preview.loopEnabled);
    object.setProperty("startTick", static_cast<juce::int64>(preview.startTick));
    object.setProperty("currentTick", static_cast<juce::int64>(preview.currentTick));
    object.setProperty("lengthTicks", static_cast<juce::int64>(preview.lengthTicks));
    object.setProperty("loopStartTick", static_cast<juce::int64>(preview.loopStartTick));
    object.setProperty("loopEndTick", static_cast<juce::int64>(preview.loopEndTick));
}

}  // namespace

void LiveRecordingFeed::appendFrameLocked(std::uint64_t sequence, std::string json) {
    frames.push_back(StoredFrame{sequence, std::move(json)});

    while (frames.size() > maximumStoredFrames) frames.pop_front();
}

void LiveRecordingFeed::storePreviewLocked(const ihub::recording::LivePreview& preview) {
    state.state = preview.state;
    state.active = preview.active;
    state.recording = preview.recording;
    state.countingIn = preview.countingIn;
    state.finalizing = preview.finalizing;
    state.loopEnabled = preview.loopEnabled;
    state.startTick = preview.startTick;
    state.currentTick = preview.currentTick;
    state.lengthTicks = preview.lengthTicks;
    state.loopStartTick = preview.loopStartTick;
    state.loopEndTick = preview.loopEndTick;
    state.tracks.clear();

    for (const auto& source : preview.tracks) {
        CachedTrack track;
        track.clipStartTick = source.clipStartTick;
        track.clipLengthTicks = source.clipLengthTicks;
        track.liveLengthTicks = source.liveLengthTicks;
        track.loopLengthTicks = source.loopLengthTicks;

        for (const auto& note : source.notes) {
            CachedNote cached;
            cached.startTick = note.startTick;
            cached.durationTicks = note.durationTicks;
            cached.pitch = note.pitch;
            cached.velocity = note.velocity;
            cached.channel = note.channel;
            track.notes[note.id] = cached;
        }

        state.tracks[source.trackId] = std::move(track);
    }
}

std::string LiveRecordingFeed::snapshotJsonLocked(std::uint64_t sequence) const {
    auto root = makeObject();
    auto* object = root.getDynamicObject();
    setBaseFrame(*object, sequence, "snapshot");
    object->setProperty("active", state.active);
    object->setProperty("state", juce::String(state.state));
    object->setProperty("recording", state.recording);
    object->setProperty("countingIn", state.countingIn);
    object->setProperty("finalizing", state.finalizing);
    object->setProperty("loopEnabled", state.loopEnabled);
    object->setProperty("startTick", static_cast<juce::int64>(state.startTick));
    object->setProperty("currentTick", static_cast<juce::int64>(state.currentTick));
    object->setProperty("lengthTicks", static_cast<juce::int64>(state.lengthTicks));
    object->setProperty("loopStartTick", static_cast<juce::int64>(state.loopStartTick));
    object->setProperty("loopEndTick", static_cast<juce::int64>(state.loopEndTick));

    juce::Array<juce::var> tracks;

    for (const auto& [trackId, track] : state.tracks) {
        auto trackVar = makeObject();
        auto* trackObject = trackVar.getDynamicObject();
        trackObject->setProperty("trackId", juce::String(trackId));
        trackObject->setProperty("clipStartTick", static_cast<juce::int64>(track.clipStartTick));
        trackObject->setProperty("clipLengthTicks",
                                 static_cast<juce::int64>(track.clipLengthTicks));
        trackObject->setProperty("liveLengthTicks",
                                 static_cast<juce::int64>(track.liveLengthTicks));
        trackObject->setProperty("loopLengthTicks",
                                 static_cast<juce::int64>(track.loopLengthTicks));

        juce::Array<juce::var> notes;

        for (const auto& [noteId, note] : track.notes) {
            ihub::recording::LiveNote liveNote;
            liveNote.id = noteId;
            liveNote.startTick = note.startTick;
            liveNote.durationTicks = note.durationTicks;
            liveNote.pitch = note.pitch;
            liveNote.velocity = note.velocity;
            liveNote.channel = note.channel;
            notes.add(noteToVar(liveNote));
        }

        trackObject->setProperty("notes", juce::var(notes));
        tracks.add(std::move(trackVar));
    }

    object->setProperty("tracks", juce::var(tracks));
    return toJson(root);
}

void LiveRecordingFeed::publish(const ihub::recording::LivePreview& preview) {
    const std::lock_guard<std::mutex> lock(mutex);

    if (!preview.active) {
        if (!wasActive) return;

        const auto sequence = ++latestSequence;
        state = FeedState{};
        state.state = preview.state;
        state.currentTick = preview.currentTick;
        wasActive = false;
        appendFrameLocked(sequence, snapshotJsonLocked(sequence));
        return;
    }

    if (!wasActive) {
        const auto sequence = ++latestSequence;
        storePreviewLocked(preview);
        wasActive = true;
        appendFrameLocked(sequence, snapshotJsonLocked(sequence));
        return;
    }

    const bool topChanged =
        state.state != preview.state || state.recording != preview.recording ||
        state.countingIn != preview.countingIn || state.finalizing != preview.finalizing ||
        state.loopEnabled != preview.loopEnabled || state.startTick != preview.startTick ||
        state.currentTick != preview.currentTick || state.lengthTicks != preview.lengthTicks ||
        state.loopStartTick != preview.loopStartTick || state.loopEndTick != preview.loopEndTick;

    juce::Array<juce::var> trackDeltas;
    juce::Array<juce::var> removedTrackIds;
    std::vector<std::pair<std::string, CachedTrack>> nextTracks;
    nextTracks.reserve(preview.tracks.size());

    for (const auto& source : preview.tracks) {
        CachedTrack nextTrack;
        nextTrack.clipStartTick = source.clipStartTick;
        nextTrack.clipLengthTicks = source.clipLengthTicks;
        nextTrack.liveLengthTicks = source.liveLengthTicks;
        nextTrack.loopLengthTicks = source.loopLengthTicks;

        const auto oldTrack = state.tracks.find(source.trackId);
        const CachedTrack* previous = oldTrack != state.tracks.end() ? &oldTrack->second : nullptr;
        bool metadataChanged = previous == nullptr ||
                               previous->clipStartTick != nextTrack.clipStartTick ||
                               previous->clipLengthTicks != nextTrack.clipLengthTicks ||
                               previous->liveLengthTicks != nextTrack.liveLengthTicks ||
                               previous->loopLengthTicks != nextTrack.loopLengthTicks;

        juce::Array<juce::var> upserts;
        juce::Array<juce::var> removes;
        std::map<std::string, CachedNote> nextNotes;

        for (const auto& note : source.notes) {
            CachedNote cached;
            cached.startTick = note.startTick;
            cached.durationTicks = note.durationTicks;
            cached.pitch = note.pitch;
            cached.velocity = note.velocity;
            cached.channel = note.channel;
            nextTrack.notes[note.id] = cached;
            nextNotes[note.id] = cached;

            bool changed = true;

            if (previous != nullptr) {
                const auto previousNote = previous->notes.find(note.id);

                if (previousNote != previous->notes.end())
                    changed = previousNote->second.startTick != cached.startTick ||
                              previousNote->second.durationTicks != cached.durationTicks ||
                              previousNote->second.pitch != cached.pitch ||
                              previousNote->second.velocity != cached.velocity ||
                              previousNote->second.channel != cached.channel;
            }

            if (changed) upserts.add(noteToVar(note));
        }

        if (previous != nullptr) {
            for (const auto& [noteId, note] : previous->notes) {
                (void)note;
                if (nextNotes.find(noteId) == nextNotes.end()) removes.add(juce::String(noteId));
            }
        }

        if (metadataChanged || !upserts.isEmpty() || !removes.isEmpty()) {
            auto trackVar = makeObject();
            auto* trackObject = trackVar.getDynamicObject();
            trackObject->setProperty("trackId", juce::String(source.trackId));
            trackObject->setProperty("clipStartTick",
                                     static_cast<juce::int64>(nextTrack.clipStartTick));
            trackObject->setProperty("clipLengthTicks",
                                     static_cast<juce::int64>(nextTrack.clipLengthTicks));
            trackObject->setProperty("liveLengthTicks",
                                     static_cast<juce::int64>(nextTrack.liveLengthTicks));
            trackObject->setProperty("loopLengthTicks",
                                     static_cast<juce::int64>(nextTrack.loopLengthTicks));
            trackObject->setProperty("upsertNotes", juce::var(upserts));
            trackObject->setProperty("removeNoteIds", juce::var(removes));
            trackDeltas.add(std::move(trackVar));
        }

        nextTracks.emplace_back(source.trackId, std::move(nextTrack));
    }

    for (const auto& [trackId, track] : state.tracks) {
        (void)track;

        if (std::none_of(preview.tracks.begin(), preview.tracks.end(),
                         [&trackId](const auto& source) { return source.trackId == trackId; }))
            removedTrackIds.add(juce::String(trackId));
    }

    const bool tracksChanged = !trackDeltas.isEmpty() || !removedTrackIds.isEmpty();

    if (!topChanged && !tracksChanged) return;

    const auto sequence = ++latestSequence;

    state.state = preview.state;
    state.active = preview.active;
    state.recording = preview.recording;
    state.countingIn = preview.countingIn;
    state.finalizing = preview.finalizing;
    state.loopEnabled = preview.loopEnabled;
    state.startTick = preview.startTick;
    state.currentTick = preview.currentTick;
    state.lengthTicks = preview.lengthTicks;
    state.loopStartTick = preview.loopStartTick;
    state.loopEndTick = preview.loopEndTick;
    state.tracks.clear();

    for (auto& [trackId, track] : nextTracks) state.tracks[trackId] = std::move(track);

    auto root = makeObject();
    auto* object = root.getDynamicObject();
    setBaseFrame(*object, sequence, "delta");
    setPreviewState(*object, preview);
    object->setProperty("tracks", juce::var(trackDeltas));
    object->setProperty("removedTrackIds", juce::var(removedTrackIds));
    appendFrameLocked(sequence, toJson(root));
}

void LiveRecordingFeed::handleClient(httplib::ws::WebSocket& websocket,
                                     const std::atomic<bool>& running) {
    websocket.set_read_timeout(0, 8000);

    std::uint64_t sentSequence = 0;
    std::string incoming;

    while (running.load(std::memory_order_acquire) && websocket.is_open()) {
        std::vector<std::string> outgoing;
        std::uint64_t nextSentSequence = sentSequence;

        {
            const std::lock_guard<std::mutex> lock(mutex);

            if (latestSequence > sentSequence) {
                constexpr std::uint64_t maximumQueuedFrames = 3;
                bool snapshotNeeded =
                    sentSequence == 0 || latestSequence - sentSequence > maximumQueuedFrames;
                std::size_t startIndex = 0;

                if (!snapshotNeeded) {
                    const auto expected = sentSequence + 1;
                    const auto found = std::find_if(frames.begin(), frames.end(),
                                                    [expected](const StoredFrame& frame) {
                                                        return frame.sequence == expected;
                                                    });

                    if (found == frames.end())
                        snapshotNeeded = true;
                    else
                        startIndex = static_cast<std::size_t>(std::distance(frames.begin(), found));
                }

                if (snapshotNeeded) {
                    outgoing.push_back(snapshotJsonLocked(latestSequence));
                    nextSentSequence = latestSequence;
                } else {
                    for (std::size_t index = startIndex; index < frames.size(); ++index) {
                        outgoing.push_back(frames[index].json);
                        nextSentSequence = frames[index].sequence;
                    }
                }
            }
        }

        for (const auto& payload : outgoing) {
            if (!websocket.send(payload)) {
                sentSequence = nextSentSequence;
                return;
            }
        }

        sentSequence = nextSentSequence;

        const auto result = websocket.read(incoming);

        if (result == httplib::ws::ReadResult::Fail) break;
    }
}

}  // namespace Api
