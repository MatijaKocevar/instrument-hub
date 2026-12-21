#include "ClipCommands.h"

#include "ArrangementCommandUtils.h"
#include "ArrangementJsonFields.h"
#include "ClipEditingUtils.h"

namespace ihub::arrangement {

bool moveClip(ArrangementData& data, const std::string& clipId, const juce::var& body,
              std::string& error, int& status) {
    if (!body.isObject()) {
        status = 400;
        error = "request body must be a JSON object";
        return false;
    }

    if (!rejectUnknownFields(body, {"revision", "trackId", "startTick"}, "move request", error)) {
        status = 400;
        return false;
    }

    std::string targetTrackId;
    std::int64_t targetStartTick = 0;
    bool hasTrack = false;
    bool hasStart = false;

    if (const auto* trackId = objectProperty(body, "trackId")) {
        if (!parseJsonString(*trackId, "trackId", targetTrackId, error)) {
            status = 400;
            return false;
        }

        hasTrack = true;
    }

    if (const auto* startTick = objectProperty(body, "startTick")) {
        if (!parseJsonInt64(*startTick, "startTick", 0, maxTimelineTicks, targetStartTick, error)) {
            status = 400;
            return false;
        }

        hasStart = true;
    }

    if (!hasTrack && !hasStart) {
        status = 400;
        error = "move request must contain \"trackId\" and/or \"startTick\"";
        return false;
    }

    auto* clip = findClipById(data, clipId);

    if (clip == nullptr) {
        status = 404;
        error = "clip not found: " + clipId;
        return false;
    }

    if (hasTrack &&
        !validateCrossTrackTarget(data, *clip, targetTrackId, "trackId", error)) {
        status = 400;
        return false;
    }

    const auto applyMove = [&](auto& value) {
        if (hasTrack) value.trackId = targetTrackId;
        if (hasStart) value.startTick = targetStartTick;
    };

    std::visit(applyMove, *clip);
    error.clear();
    status = 200;
    return true;
}

}  // namespace ihub::arrangement
