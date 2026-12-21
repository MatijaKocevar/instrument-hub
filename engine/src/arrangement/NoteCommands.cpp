#include "NoteCommands.h"

namespace ihub::arrangement {

bool applyNoteCommand(ArrangementModel& model, const std::string& operation,
                      const std::string& clipId, const std::string& noteId,
                      std::int64_t revision, const juce::var& body, ArrangementSnapshot& out,
                      std::string& error, int& status,
                      const ArrangementDataValidator& validator) {
    if (operation == "replace-notes") {
        return model.apply(
            revision,
            [&clipId, &body](ArrangementData& next, std::string& mutatingError,
                             int& mutatingStatus) {
                return replaceClipNotes(next, clipId, body, mutatingError, mutatingStatus);
            },
            out, error, status, validator);
    }

    if (operation == "add-note") {
        return model.apply(
            revision,
            [&clipId, &body](ArrangementData& next, std::string& mutatingError,
                             int& mutatingStatus) {
                return addClipNote(next, clipId, body, mutatingError, mutatingStatus);
            },
            out, error, status, validator);
    }

    if (operation == "update-note") {
        return model.apply(
            revision,
            [&clipId, &noteId, &body](ArrangementData& next, std::string& mutatingError,
                                      int& mutatingStatus) {
                return updateClipNote(next, clipId, noteId, body, mutatingError, mutatingStatus);
            },
            out, error, status, validator);
    }

    if (operation == "delete-note") {
        return model.apply(
            revision,
            [&clipId, &noteId, &body](ArrangementData& next, std::string& mutatingError,
                                      int& mutatingStatus) {
                return deleteClipNote(next, clipId, noteId, body, mutatingError, mutatingStatus);
            },
            out, error, status, validator);
    }

    if (operation == "quantize-notes") {
        return model.apply(
            revision,
            [&clipId, &body](ArrangementData& next, std::string& mutatingError,
                             int& mutatingStatus) {
                return quantizeClipNotes(next, clipId, body, mutatingError, mutatingStatus);
            },
            out, error, status, validator);
    }

    status = 400;
    error = "unknown note command: " + operation;
    return false;
}

}  // namespace ihub::arrangement
