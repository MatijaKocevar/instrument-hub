#include "ArrangementCommands.h"

#include "ArrangementCommandUtils.h"
#include "ArrangementJsonFields.h"
#include "ClipCommands.h"

#include <algorithm>

namespace ihub::arrangement {

namespace {

bool patchSettings(ArrangementData& data, const juce::var& body, std::string& error, int& status) {
    if (!body.isObject()) {
        status = 400;
        error = "request body must be a JSON object";
        return false;
    }

    const auto& properties = body.getDynamicObject()->getProperties();
    bool changed = false;

    for (int index = 0; index < properties.size(); ++index) {
        const auto name = properties.getName(index).toString().toStdString();
        const auto& value = properties.getValueAt(index);

        if (name == "revision") continue;

        if (name == "snapTicks") {
            std::int64_t snapTicks = 0;

            if (!parseJsonInt64(value, "snapTicks", 1, maxSnapTicks, snapTicks, error)) {
                status = 400;
                return false;
            }

            data.settings.snapTicks = snapTicks;
            changed = true;
            continue;
        }

        if (name == "recordingLatencyCompensationMs") {
            double latencyMs = 0.0;

            if (!parseJsonFiniteNumber(value, "recordingLatencyCompensationMs", latencyMs, error)) {
                status = 400;
                return false;
            }

            if (latencyMs < 0.0 || latencyMs > 1000.0) {
                status = 400;
                error = "recordingLatencyCompensationMs must be between 0 and 1000";
                return false;
            }

            data.settings.recordingLatencyCompensationMs = latencyMs;
            changed = true;
            continue;
        }

        status = 400;
        error = "unknown arrangement setting: " + name;
        return false;
    }

    if (!changed) {
        status = 400;
        error = "settings patch must contain at least one field";
        return false;
    }

    return true;
}

bool patchTrack(ArrangementData& data, const std::string& trackId, const juce::var& body,
                std::string& error, int& status) {
    if (!body.isObject()) {
        status = 400;
        error = "request body must be a JSON object";
        return false;
    }

    const auto found =
        std::find_if(data.tracks.begin(), data.tracks.end(),
                     [&trackId](const TrackArrangement& track) { return track.id == trackId; });

    if (found == data.tracks.end()) {
        status = 404;
        error = "unknown track: " + trackId;
        return false;
    }

    const auto& properties = body.getDynamicObject()->getProperties();
    bool changed = false;

    for (int index = 0; index < properties.size(); ++index) {
        const auto name = properties.getName(index).toString().toStdString();
        const auto& value = properties.getValueAt(index);

        if (name == "revision") continue;

        if (name == "armed") {
            if (!parseJsonBool(value, "armed", found->armed, error)) {
                status = 400;
                return false;
            }
        } else if (name == "monitored") {
            if (!parseJsonBool(value, "monitored", found->monitored, error)) {
                status = 400;
                return false;
            }
        } else if (name == "recordMode") {
            std::string text;

            if (!parseJsonString(value, "recordMode", text, error)) {
                status = 400;
                return false;
            }

            if (!recordModeFromString(text, found->recordMode)) {
                status = 400;
                error = "recordMode must be \"midi\" or \"audio\"";
                return false;
            }
        } else if (name == "overdub") {
            if (!parseJsonBool(value, "overdub", found->overdub, error)) {
                status = 400;
                return false;
            }
        } else {
            status = 400;
            error = "unknown track arrangement field: " + name;
            return false;
        }

        changed = true;
    }

    if (!changed) {
        status = 400;
        error = "track arrangement patch must contain at least one field";
        return false;
    }

    return true;
}

}  // namespace

bool applyArrangementCommand(ArrangementModel& model, const std::string& operation,
                             const std::string& targetId, const std::string& secondaryId,
                             const juce::var& body, ArrangementSnapshot& out, std::string& error,
                             int& status, const ArrangementDataValidator& validator) {
    if (operation == "create-clip" || operation == "update-clip" || operation == "delete-clip" ||
        operation == "split-clip" || operation == "duplicate-clip" || operation == "move-clip" ||
        operation == "replace-notes" || operation == "add-note" || operation == "update-note" ||
        operation == "delete-note" || operation == "quantize-notes")
        return applyClipCommand(model, operation, targetId, secondaryId, body, out, error, status,
                                validator);

    std::int64_t revision = 0;

    if (!readRevision(body, revision, error)) {
        status = 400;
        return false;
    }

    if (operation == "patch-settings") {
        return model.apply(
            revision,
            [&body](ArrangementData& next, std::string& mutatingError, int& mutatingStatus) {
                return patchSettings(next, body, mutatingError, mutatingStatus);
            },
            out, error, status, validator);
    }

    if (operation == "patch-track") {
        return model.apply(
            revision,
            [&targetId, &body](ArrangementData& next, std::string& mutatingError,
                               int& mutatingStatus) {
                return patchTrack(next, targetId, body, mutatingError, mutatingStatus);
            },
            out, error, status, validator);
    }

    if (operation == "undo") return model.undo(revision, out, error, status);

    if (operation == "redo") return model.redo(revision, out, error, status);

    status = 400;
    error = "unknown arrangement command: " + operation;
    return false;
}

}  // namespace ihub::arrangement
