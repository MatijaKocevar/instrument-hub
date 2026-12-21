#include "ClipCommands.h"

#include "ArrangementCommandUtils.h"
#include "NoteCommands.h"

namespace ihub::arrangement {

namespace {

bool isNoteOperation(const std::string& operation) {
    return operation == "replace-notes" || operation == "add-note" || operation == "update-note" ||
           operation == "delete-note" || operation == "quantize-notes";
}

}  // namespace

bool applyClipCommand(ArrangementModel& model, const std::string& operation,
                      const std::string& clipId, const std::string& secondaryId,
                      const juce::var& body, ArrangementSnapshot& out, std::string& error,
                      int& status, const ArrangementDataValidator& validator) {
    std::int64_t revision = 0;

    if (!readRevision(body, revision, error)) {
        status = 400;
        return false;
    }

    if (isNoteOperation(operation))
        return applyNoteCommand(model, operation, clipId, secondaryId, revision, body, out, error,
                                status, validator);

    if (operation == "create-clip") {
        return model.apply(
            revision,
            [&body](ArrangementData& next, std::string& mutatingError, int& mutatingStatus) {
                return createClip(next, body, mutatingError, mutatingStatus);
            },
            out, error, status, validator);
    }

    if (operation == "update-clip") {
        return model.apply(
            revision,
            [&clipId, &body](ArrangementData& next, std::string& mutatingError,
                             int& mutatingStatus) {
                return updateClip(next, clipId, body, mutatingError, mutatingStatus);
            },
            out, error, status, validator);
    }

    if (operation == "delete-clip") {
        return model.apply(
            revision,
            [&clipId, &body](ArrangementData& next, std::string& mutatingError,
                             int& mutatingStatus) {
                return deleteClip(next, clipId, body, mutatingError, mutatingStatus);
            },
            out, error, status, validator);
    }

    if (operation == "split-clip") {
        return model.apply(
            revision,
            [&clipId, &body](ArrangementData& next, std::string& mutatingError,
                             int& mutatingStatus) {
                return splitClip(next, clipId, body, mutatingError, mutatingStatus);
            },
            out, error, status, validator);
    }

    if (operation == "duplicate-clip") {
        return model.apply(
            revision,
            [&clipId, &body](ArrangementData& next, std::string& mutatingError,
                             int& mutatingStatus) {
                return duplicateClip(next, clipId, body, mutatingError, mutatingStatus);
            },
            out, error, status, validator);
    }

    if (operation == "move-clip") {
        return model.apply(
            revision,
            [&clipId, &body](ArrangementData& next, std::string& mutatingError,
                             int& mutatingStatus) {
                return moveClip(next, clipId, body, mutatingError, mutatingStatus);
            },
            out, error, status, validator);
    }

    status = 400;
    error = "unknown clip command: " + operation;
    return false;
}

}  // namespace ihub::arrangement
