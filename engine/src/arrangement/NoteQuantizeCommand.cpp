#include "NoteCommands.h"

#include "ArrangementCommandUtils.h"
#include "ArrangementJsonFields.h"
#include "NoteCommandUtils.h"

#include <algorithm>
#include <cmath>

namespace ihub::arrangement {

namespace {

std::int64_t quantizedValue(std::int64_t value, std::int64_t gridTicks, double strength) {
    const auto target =
        static_cast<double>(std::llround(static_cast<double>(value) / gridTicks) * gridTicks);
    return static_cast<std::int64_t>(
        std::llround(static_cast<double>(value) + (target - value) * strength));
}

}  // namespace

bool quantizeClipNotes(ArrangementData& data, const std::string& clipId, const juce::var& body,
                       std::string& error, int& status) {
    if (!body.isObject()) {
        status = 400;
        error = "request body must be a JSON object";
        return false;
    }

    if (!rejectUnknownFields(body,
                             {"revision", "gridTicks", "strength", "quantizeDurations"},
                             "quantize request", error)) {
        status = 400;
        return false;
    }

    const auto* gridProperty = objectProperty(body, "gridTicks");

    if (gridProperty == nullptr) {
        status = 400;
        error = "quantize request must contain \"gridTicks\"";
        return false;
    }

    std::int64_t gridTicks = 0;

    if (!parseJsonInt64(*gridProperty, "gridTicks", 1, maxSnapTicks, gridTicks, error)) {
        status = 400;
        return false;
    }

    double strength = 1.0;

    if (const auto* strengthProperty = objectProperty(body, "strength")) {
        if (!parseJsonFiniteNumber(*strengthProperty, "strength", strength, error)) {
            status = 400;
            return false;
        }

        if (strength < 0.0 || strength > 1.0) {
            status = 400;
            error = "strength must be between 0 and 1";
            return false;
        }
    }

    bool quantizeDurations = false;

    if (const auto* durationsProperty = objectProperty(body, "quantizeDurations")) {
        if (!parseJsonBool(*durationsProperty, "quantizeDurations", quantizeDurations, error)) {
            status = 400;
            return false;
        }
    }

    auto* clip = findMidiClipForCommand(data, clipId, error, status);

    if (clip == nullptr) return false;

    for (auto& note : clip->notes) {
        auto duration = note.durationTicks;

        if (quantizeDurations) {
            const auto targetDuration = std::max<std::int64_t>(
                gridTicks,
                static_cast<std::int64_t>(
                    std::llround(static_cast<double>(duration) / gridTicks) * gridTicks));
            duration = static_cast<std::int64_t>(
                std::llround(static_cast<double>(duration) +
                             static_cast<double>(targetDuration - duration) * strength));
            duration = std::clamp<std::int64_t>(duration, 1, clip->lengthTicks);
        }

        const auto maxStart = clip->lengthTicks - duration;
        auto start = quantizedValue(note.startTick, gridTicks, strength);
        start = std::clamp<std::int64_t>(start, 0, maxStart);

        note.startTick = start;
        note.durationTicks = duration;
    }

    error.clear();
    status = 200;
    return true;
}

}  // namespace ihub::arrangement
