#include "ClipCommands.h"

#include "ArrangementCommandUtils.h"
#include "ArrangementJsonFields.h"
#include "ClipEditingUtils.h"
#include "ClipSplitHelpers.h"

#include <algorithm>

namespace ihub::arrangement {

bool splitClip(ArrangementData& data, const std::string& clipId, const juce::var& body,
               std::string& error, int& status) {
    if (!body.isObject()) {
        status = 400;
        error = "request body must be a JSON object";
        return false;
    }

    if (!rejectUnknownFields(body, {"revision", "splitTick"}, "split request", error)) {
        status = 400;
        return false;
    }

    const auto* splitProperty = objectProperty(body, "splitTick");

    if (splitProperty == nullptr) {
        status = 400;
        error = "split request must contain \"splitTick\"";
        return false;
    }

    std::int64_t splitTick = 0;

    if (!parseJsonInt64(*splitProperty, "splitTick", 0, maxTimelineTicks, splitTick, error)) {
        status = 400;
        return false;
    }

    auto* found = findClipById(data, clipId);

    if (found == nullptr) {
        status = 404;
        error = "clip not found: " + clipId;
        return false;
    }

    if (static_cast<int>(data.clips.size()) >= maxClips) {
        status = 400;
        error = "arrangement can hold at most " + std::to_string(maxClips) + " clips";
        return false;
    }

    const auto clipStart = std::visit([](const auto& clip) { return clip.startTick; }, *found);
    const auto clipLength = std::visit([](const auto& clip) { return clip.lengthTicks; }, *found);
    const auto clipEnd = clipStart + clipLength;

    if (splitTick <= clipStart || splitTick >= clipEnd) {
        status = 400;
        error = "splitTick must be strictly inside the clip [startTick, startTick + lengthTicks)";
        return false;
    }

    const auto leftLength = splitTick - clipStart;
    const auto rightLength = clipEnd - splitTick;

    Clip left = *found;
    Clip right = *found;

    std::visit(
        [&](auto& value) {
            value.lengthTicks = leftLength;
        },
        left);

    std::visit(
        [&](auto& value) {
            value.id = generateClipId(data);
            value.startTick = splitTick;
            value.lengthTicks = rightLength;
        },
        right);

    if (const auto* midi = std::get_if<MidiClip>(&*found)) {
        auto& leftMidi = std::get<MidiClip>(left);
        auto& rightMidi = std::get<MidiClip>(right);
        splitMidiContent(*midi, leftLength, leftMidi, rightMidi);
    } else {
        const auto& audio = std::get<AudioClip>(*found);
        auto& leftAudio = std::get<AudioClip>(left);
        auto& rightAudio = std::get<AudioClip>(right);

        if (!splitAudioContent(audio, leftLength, leftAudio, rightAudio, error)) {
            status = 400;
            return false;
        }
    }

    *found = std::move(left);
    data.clips.push_back(std::move(right));
    error.clear();
    status = 200;
    return true;
}

}  // namespace ihub::arrangement
