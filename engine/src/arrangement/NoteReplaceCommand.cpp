#include "NoteCommands.h"

#include "ArrangementCommandUtils.h"
#include "ClipJson.h"
#include "NoteCommandUtils.h"

#include <utility>
#include <vector>

namespace ihub::arrangement {

bool replaceClipNotes(ArrangementData& data, const std::string& clipId, const juce::var& body,
                      std::string& error, int& status) {
    if (!body.isObject()) {
        status = 400;
        error = "request body must be a JSON object";
        return false;
    }

    if (!rejectUnknownFields(body, {"revision", "notes", "sustain"}, "replace notes request",
                             error)) {
        status = 400;
        return false;
    }

    const auto* notesProperty = objectProperty(body, "notes");

    if (notesProperty == nullptr) {
        status = 400;
        error = "replace notes request must contain \"notes\"";
        return false;
    }

    std::vector<MidiNote> notes;

    if (!parseMidiNoteArray(*notesProperty, "notes", notes, error, true)) {
        status = 400;
        return false;
    }

    const auto* sustainProperty = objectProperty(body, "sustain");
    std::vector<SustainEvent> sustain;

    if (sustainProperty != nullptr &&
        !parseSustainEventArray(*sustainProperty, "sustain", sustain, error)) {
        status = 400;
        return false;
    }

    auto* clip = findMidiClipForCommand(data, clipId, error, status);

    if (clip == nullptr) return false;

    clip->notes = std::move(notes);

    if (sustainProperty != nullptr) clip->sustain = std::move(sustain);

    error.clear();
    status = 200;
    return true;
}

}  // namespace ihub::arrangement
