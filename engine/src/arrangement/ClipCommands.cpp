#include "ClipCommands.h"

#include "ArrangementCommandUtils.h"

namespace ihub::arrangement {

bool applyClipCommand(ArrangementModel& model, const std::string& operation,
                      const std::string& clipId, const juce::var& body, ArrangementSnapshot& out,
                      std::string& error, int& status) {
    std::int64_t revision = 0;

    if (!readRevision(body, revision, error)) {
        status = 400;
        return false;
    }

    if (operation == "create-clip") {
        return model.apply(
            revision,
            [&body](ArrangementData& next, std::string& mutatingError, int& mutatingStatus) {
                return createClip(next, body, mutatingError, mutatingStatus);
            },
            out, error, status);
    }

    if (operation == "update-clip") {
        return model.apply(
            revision,
            [&clipId, &body](ArrangementData& next, std::string& mutatingError,
                             int& mutatingStatus) {
                return updateClip(next, clipId, body, mutatingError, mutatingStatus);
            },
            out, error, status);
    }

    if (operation == "delete-clip") {
        return model.apply(
            revision,
            [&clipId, &body](ArrangementData& next, std::string& mutatingError,
                             int& mutatingStatus) {
                return deleteClip(next, clipId, body, mutatingError, mutatingStatus);
            },
            out, error, status);
    }

    status = 400;
    error = "unknown clip command: " + operation;
    return false;
}

}  // namespace ihub::arrangement
