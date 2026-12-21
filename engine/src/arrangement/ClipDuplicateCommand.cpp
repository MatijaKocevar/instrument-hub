#include "ClipCommands.h"

#include "ArrangementCommandUtils.h"
#include "ArrangementJsonFields.h"
#include "ClipEditingUtils.h"

namespace ihub::arrangement {

bool duplicateClip(ArrangementData& data, const std::string& clipId, const juce::var& body,
                   std::string& error, int& status) {
    if (!body.isObject()) {
        status = 400;
        error = "request body must be a JSON object";
        return false;
    }

    if (!rejectUnknownFields(body, {"revision", "targetTrackId", "startTick"}, "duplicate request",
                             error)) {
        status = 400;
        return false;
    }

    std::string targetTrackId;
    std::int64_t targetStartTick = 0;
    bool hasTrack = false;
    bool hasStart = false;

    if (const auto* trackId = objectProperty(body, "targetTrackId")) {
        if (!parseJsonString(*trackId, "targetTrackId", targetTrackId, error)) {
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

    auto* source = findClipById(data, clipId);

    if (source == nullptr) {
        status = 404;
        error = "clip not found: " + clipId;
        return false;
    }

    if (static_cast<int>(data.clips.size()) >= maxClips) {
        status = 400;
        error = "arrangement can hold at most " + std::to_string(maxClips) + " clips";
        return false;
    }

    if (hasTrack &&
        !validateCrossTrackTarget(data, *source, targetTrackId, "targetTrackId", error)) {
        status = 400;
        return false;
    }

    Clip copy = *source;
    const auto originalStart = std::visit([](const auto& clip) { return clip.startTick; }, copy);
    const auto originalLength =
        std::visit([](const auto& clip) { return clip.lengthTicks; }, copy);
    const auto sourceTrack = clipTrackId(*source);

    if (!hasStart) targetStartTick = originalStart + originalLength;

    if (!hasTrack) targetTrackId = sourceTrack;

    if (targetStartTick > maxTimelineTicks ||
        targetStartTick > maxTimelineTicks - originalLength) {
        status = 400;
        error = "duplicate clip would exceed the timeline limit";
        return false;
    }

    const auto newId = generateClipId(data);

    std::visit(
        [&](auto& value) {
            value.id = newId;
            value.trackId = targetTrackId;
            value.startTick = targetStartTick;
        },
        copy);

    data.clips.push_back(std::move(copy));
    error.clear();
    status = 200;
    return true;
}

}  // namespace ihub::arrangement
