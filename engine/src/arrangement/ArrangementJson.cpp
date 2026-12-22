#include "ArrangementJson.h"

#include "ArrangementJsonFields.h"
#include "ClipJson.h"

#include <utility>

namespace ihub::arrangement {

juce::var arrangementSettingsToVar(const ArrangementSettings& settings) {
    auto value = makeJsonObject();
    auto* object = value.getDynamicObject();
    object->setProperty("snapTicks", static_cast<juce::int64>(settings.snapTicks));
    object->setProperty("recordingLatencyCompensationMs", settings.recordingLatencyCompensationMs);
    return value;
}

juce::var trackArrangementToVar(const TrackArrangement& track) {
    auto value = makeJsonObject();
    auto* object = value.getDynamicObject();

    object->setProperty("id", juce::String(track.id));
    object->setProperty("armed", track.armed);
    object->setProperty("monitored", track.monitored);
    object->setProperty("recordMode", juce::String(toString(track.recordMode)));
    object->setProperty("overdub", track.overdub);
    return value;
}

juce::var arrangementDataToVar(const ArrangementData& data) {
    auto value = makeJsonObject();
    auto* object = value.getDynamicObject();

    object->setProperty("settings", arrangementSettingsToVar(data.settings));

    juce::Array<juce::var> tracks;

    for (const auto& track : data.tracks) tracks.add(trackArrangementToVar(track));

    object->setProperty("tracks", juce::var(tracks));

    juce::Array<juce::var> clips;

    for (const auto& clip : data.clips) clips.add(clipToVar(clip));

    object->setProperty("clips", juce::var(clips));
    return value;
}

bool parseArrangementData(const juce::var& value, const std::string& context,
                          ArrangementData& destination, std::string& error) {
    if (!value.isObject()) {
        error = context + ": expected an object";
        return false;
    }

    ArrangementData data;
    auto* object = value.getDynamicObject();

    if (const auto* settingsProperty = object->getProperties().getVarPointer("settings")) {
        if (!settingsProperty->isObject()) {
            error = context + ".settings: expected an object";
            return false;
        }

        auto* settingsObject = settingsProperty->getDynamicObject();

        if (const auto* snap = settingsObject->getProperties().getVarPointer("snapTicks")) {
            if (!parseJsonInt64(*snap, context + ".settings.snapTicks", 1, maxSnapTicks,
                                data.settings.snapTicks, error))
                return false;
        }

        if (const auto* latency =
                settingsObject->getProperties().getVarPointer("recordingLatencyCompensationMs")) {
            if (!parseJsonFiniteNumber(*latency,
                                       context + ".settings.recordingLatencyCompensationMs",
                                       data.settings.recordingLatencyCompensationMs, error))
                return false;

            if (data.settings.recordingLatencyCompensationMs < 0.0 ||
                data.settings.recordingLatencyCompensationMs > 1000.0) {
                error =
                    context + ".settings.recordingLatencyCompensationMs must be between 0 and 1000";
                return false;
            }
        }
    }

    if (const auto* tracksProperty = object->getProperties().getVarPointer("tracks")) {
        const auto* array = tracksProperty->getArray();

        if (array == nullptr) {
            error = context + ".tracks: expected an array";
            return false;
        }

        if (array->size() > maxTrackCount) {
            error = context + ".tracks: at most " + std::to_string(maxTrackCount) +
                    " tracks are allowed";
            return false;
        }

        for (int index = 0; index < array->size(); ++index) {
            const auto& item = array->getReference(index);
            const auto itemContext = context + ".tracks[" + std::to_string(index) + "]";

            if (!item.isObject()) {
                error = itemContext + ": expected an object";
                return false;
            }

            auto* itemObject = item.getDynamicObject();
            const auto* idProperty = itemObject->getProperties().getVarPointer("id");

            if (idProperty == nullptr) {
                error = itemContext + ": missing \"id\"";
                return false;
            }

            TrackArrangement track;

            if (!parseJsonString(*idProperty, itemContext + ".id", track.id, error)) return false;

            if (const auto* armed = itemObject->getProperties().getVarPointer("armed")) {
                if (!parseJsonBool(*armed, itemContext + ".armed", track.armed, error))
                    return false;
            }

            if (const auto* monitored = itemObject->getProperties().getVarPointer("monitored")) {
                if (!parseJsonBool(*monitored, itemContext + ".monitored", track.monitored, error))
                    return false;
            }

            if (const auto* mode = itemObject->getProperties().getVarPointer("recordMode")) {
                std::string modeText;

                if (!parseJsonString(*mode, itemContext + ".recordMode", modeText, error))
                    return false;

                if (!recordModeFromString(modeText, track.recordMode)) {
                    error = itemContext + ".recordMode: expected \"midi\" or \"audio\"";
                    return false;
                }
            }

            if (const auto* overdub = itemObject->getProperties().getVarPointer("overdub")) {
                if (!parseJsonBool(*overdub, itemContext + ".overdub", track.overdub, error))
                    return false;
            }

            data.tracks.push_back(std::move(track));
        }
    }

    if (const auto* clipsProperty = object->getProperties().getVarPointer("clips")) {
        const auto* array = clipsProperty->getArray();

        if (array == nullptr) {
            error = context + ".clips: expected an array";
            return false;
        }

        if (array->size() > maxClips) {
            error = context + ".clips: at most " + std::to_string(maxClips) + " clips are allowed";
            return false;
        }

        data.clips.reserve(static_cast<std::size_t>(array->size()));

        for (int index = 0; index < array->size(); ++index) {
            Clip clip;
            const auto itemContext = context + ".clips[" + std::to_string(index) + "]";

            if (!parseClipVar(array->getReference(index), itemContext, clip, error, false, false))
                return false;

            data.clips.push_back(std::move(clip));
        }
    }

    destination = std::move(data);
    error.clear();
    return true;
}

}  // namespace ihub::arrangement
