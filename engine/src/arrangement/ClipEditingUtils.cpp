#include "ClipEditingUtils.h"

#include <juce_core/juce_core.h>

#include <algorithm>
#include <set>

namespace ihub::arrangement {

namespace {

bool noteIdExists(const std::vector<MidiNote>& notes, const std::string& id) {
    return std::any_of(notes.begin(), notes.end(),
                       [&id](const MidiNote& note) { return note.id == id; });
}

const TrackArrangement* findTrack(const ArrangementData& data, const std::string& trackId) {
    const auto found =
        std::find_if(data.tracks.begin(), data.tracks.end(),
                     [&trackId](const TrackArrangement& track) { return track.id == trackId; });
    return found == data.tracks.end() ? nullptr : &*found;
}

}  // namespace

Clip* findClipById(ArrangementData& data, const std::string& clipId) {
    const auto found =
        std::find_if(data.clips.begin(), data.clips.end(),
                     [&clipId](const Clip& clip) { return ihub::arrangement::clipId(clip) == clipId; });
    return found == data.clips.end() ? nullptr : &*found;
}

const Clip* findClipById(const ArrangementData& data, const std::string& clipId) {
    const auto found =
        std::find_if(data.clips.begin(), data.clips.end(),
                     [&clipId](const Clip& clip) { return ihub::arrangement::clipId(clip) == clipId; });
    return found == data.clips.end() ? nullptr : &*found;
}

std::string generateClipId(const ArrangementData& data) {
    std::string id;

    do {
        id = "clip-" + juce::Uuid().toString().toStdString();
    } while (findClipById(data, id) != nullptr);

    return id;
}

std::string generateNoteId(const std::vector<MidiNote>& existing) {
    std::string id;

    do {
        id = "note-" + juce::Uuid().toString().toStdString();
    } while (noteIdExists(existing, id));

    return id;
}

bool validateCrossTrackTarget(const ArrangementData& data, const Clip& clip,
                              const std::string& targetTrackId, const std::string& fieldName,
                              std::string& error) {
    if (targetTrackId.empty()) {
        error = fieldName + " must not be empty";
        return false;
    }

    if (targetTrackId == clipTrackId(clip)) return true;

    const auto* track = findTrack(data, targetTrackId);

    if (track == nullptr) {
        error = "unknown track: " + targetTrackId;
        return false;
    }

    const auto required = isMidiClip(clip) ? RecordMode::midi : RecordMode::audio;

    if (track->recordMode != required) {
        error = std::string(isMidiClip(clip) ? "MIDI" : "audio") + " clips can only be " +
                (fieldName == "targetTrackId" ? "duplicated" : "moved") + " to " +
                toString(required) + " tracks (track \"" + targetTrackId + "\" has recordMode \"" +
                toString(track->recordMode) + "\")";
        return false;
    }

    return true;
}

}  // namespace ihub::arrangement
