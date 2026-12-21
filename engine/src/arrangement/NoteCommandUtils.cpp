#include "NoteCommandUtils.h"

#include "ClipEditingUtils.h"
#include "ClipJson.h"

#include <algorithm>

namespace ihub::arrangement {

MidiClip* findMidiClipForCommand(ArrangementData& data, const std::string& clipId,
                                 std::string& error, int& status) {
    auto* clip = findClipById(data, clipId);

    if (clip == nullptr) {
        status = 404;
        error = "MIDI clip not found: " + clipId;
        return nullptr;
    }

    auto* midi = std::get_if<MidiClip>(clip);

    if (midi == nullptr) {
        status = 404;
        error = "MIDI clip not found: " + clipId + " (clip is not a MIDI clip)";
        return nullptr;
    }

    return midi;
}

bool parseNoteObject(const juce::var& value, const std::string& context, MidiNote& note,
                     std::string& error) {
    return parseMidiNoteVar(value, context, note, error, true, true);
}

void ensureUniqueGeneratedNoteId(MidiNote& note, const std::vector<MidiNote>& existing,
                                 bool generated) {
    if (!generated) return;

    const bool collision =
        std::any_of(existing.begin(), existing.end(),
                    [&note](const MidiNote& candidate) { return candidate.id == note.id; });

    if (collision) note.id = generateNoteId(existing);
}

}  // namespace ihub::arrangement
