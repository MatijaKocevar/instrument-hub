#include "NoteCommands.h"

#include "ArrangementCommandUtils.h"
#include "ArrangementJsonFields.h"
#include "NoteCommandUtils.h"

#include <algorithm>

namespace ihub::arrangement {

namespace {

MidiNote* findNote(std::vector<MidiNote>& notes, const std::string& noteId) {
    const auto found =
        std::find_if(notes.begin(), notes.end(),
                     [&noteId](const MidiNote& note) { return note.id == noteId; });
    return found == notes.end() ? nullptr : &*found;
}

}  // namespace

bool addClipNote(ArrangementData& data, const std::string& clipId, const juce::var& body,
                 std::string& error, int& status) {
    if (!body.isObject()) {
        status = 400;
        error = "request body must be a JSON object";
        return false;
    }

    if (!rejectUnknownFields(body, {"revision", "note"}, "add note request", error)) {
        status = 400;
        return false;
    }

    const auto* noteProperty = objectProperty(body, "note");

    if (noteProperty == nullptr) {
        status = 400;
        error = "add note request must contain \"note\"";
        return false;
    }

    MidiNote note;
    const bool hasExplicitId = objectProperty(*noteProperty, "id") != nullptr;

    if (!parseNoteObject(*noteProperty, "note", note, error)) {
        status = 400;
        return false;
    }

    auto* clip = findMidiClipForCommand(data, clipId, error, status);

    if (clip == nullptr) return false;

    if (static_cast<int>(clip->notes.size()) >= maxNotesPerClip) {
        status = 400;
        error = "clip " + clipId + ": at most " + std::to_string(maxNotesPerClip) +
                " notes are allowed";
        return false;
    }

    ensureUniqueGeneratedNoteId(note, clip->notes, !hasExplicitId);

    if (hasExplicitId && findNote(clip->notes, note.id) != nullptr) {
        status = 400;
        error = "note id already exists: " + note.id;
        return false;
    }

    clip->notes.push_back(std::move(note));
    error.clear();
    status = 200;
    return true;
}

bool updateClipNote(ArrangementData& data, const std::string& clipId, const std::string& noteId,
                    const juce::var& body, std::string& error, int& status) {
    if (!body.isObject()) {
        status = 400;
        error = "request body must be a JSON object";
        return false;
    }

    if (!rejectUnknownFields(
            body, {"revision", "startTick", "durationTicks", "pitch", "velocity", "channel"},
            "update note request", error)) {
        status = 400;
        return false;
    }

    auto* clip = findMidiClipForCommand(data, clipId, error, status);

    if (clip == nullptr) return false;

    auto* note = findNote(clip->notes, noteId);

    if (note == nullptr) {
        status = 404;
        error = "note not found: " + noteId;
        return false;
    }

    MidiNote updated = *note;
    const auto& properties = body.getDynamicObject()->getProperties();
    bool changed = false;

    for (int index = 0; index < properties.size(); ++index) {
        const auto name = properties.getName(index).toString().toStdString();
        const auto& value = properties.getValueAt(index);

        if (name == "revision") continue;

        if (name == "startTick") {
            if (!parseJsonInt64(value, name, 0, maxTimelineTicks, updated.startTick, error)) {
                status = 400;
                return false;
            }
        } else if (name == "durationTicks") {
            if (!parseJsonInt64(value, name, 1, maxTimelineTicks, updated.durationTicks, error)) {
                status = 400;
                return false;
            }
        } else if (name == "pitch") {
            if (!parseJsonInt(value, name, 0, maxPitch, updated.pitch, error)) {
                status = 400;
                return false;
            }
        } else if (name == "velocity") {
            if (!parseJsonInt(value, name, minVelocity, maxVelocity, updated.velocity, error)) {
                status = 400;
                return false;
            }
        } else if (name == "channel") {
            if (!parseJsonInt(value, name, 1, maxChannel, updated.channel, error)) {
                status = 400;
                return false;
            }
        }

        changed = true;
    }

    if (!changed) {
        status = 400;
        error = "note update must contain at least one field";
        return false;
    }

    *note = std::move(updated);
    error.clear();
    status = 200;
    return true;
}

bool deleteClipNote(ArrangementData& data, const std::string& clipId, const std::string& noteId,
                    const juce::var& body, std::string& error, int& status) {
    if (!body.isObject()) {
        status = 400;
        error = "request body must be a JSON object";
        return false;
    }

    if (!rejectUnknownFields(body, {"revision"}, "delete note request", error)) {
        status = 400;
        return false;
    }

    auto* clip = findMidiClipForCommand(data, clipId, error, status);

    if (clip == nullptr) return false;

    const auto found =
        std::find_if(clip->notes.begin(), clip->notes.end(),
                     [&noteId](const MidiNote& note) { return note.id == noteId; });

    if (found == clip->notes.end()) {
        status = 404;
        error = "note not found: " + noteId;
        return false;
    }

    clip->notes.erase(found);
    error.clear();
    status = 200;
    return true;
}

}  // namespace ihub::arrangement
