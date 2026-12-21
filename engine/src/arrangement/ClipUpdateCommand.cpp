#include "ClipCommands.h"

#include "ArrangementJsonFields.h"
#include "ClipJson.h"

#include <algorithm>
#include <set>
#include <vector>

namespace ihub::arrangement {

namespace {

bool rejectFieldAlreadyExists(std::set<std::string>& seen, const std::string& key,
                              std::string& error) {
    if (!seen.insert(key).second) {
        error = "duplicate clip field: " + key;
        return false;
    }

    return true;
}

std::vector<MidiNote> trimNotesToLength(const std::vector<MidiNote>& notes,
                                        std::int64_t lengthTicks) {
    std::vector<MidiNote> result;
    result.reserve(notes.size());

    for (const auto& note : notes) {
        if (note.startTick >= lengthTicks) continue;

        MidiNote trimmed = note;
        trimmed.durationTicks = std::min(note.durationTicks, lengthTicks - note.startTick);
        result.push_back(std::move(trimmed));
    }

    return result;
}

std::vector<SustainEvent> trimSustainToLength(const std::vector<SustainEvent>& events,
                                              std::int64_t lengthTicks) {
    std::vector<SustainEvent> result;
    result.reserve(events.size());

    for (const auto& event : events)
        if (event.tick < lengthTicks) result.push_back(event);

    return result;
}

bool applyMidiPatch(MidiClip& clip, const juce::var& body, std::string& error) {
    std::set<std::string> seen;
    const auto& properties = body.getDynamicObject()->getProperties();

    for (int index = 0; index < properties.size(); ++index) {
        const auto name = properties.getName(index).toString().toStdString();
        const auto& value = properties.getValueAt(index);

        if (name == "revision") continue;

        if (!rejectFieldAlreadyExists(seen, name, error)) return false;

        if (name == "name") {
            if (!parseJsonString(value, name, clip.name, error)) return false;
        } else if (name == "colour") {
            if (!parseJsonString(value, name, clip.colour, error)) return false;
        } else if (name == "muted") {
            if (!parseJsonBool(value, name, clip.muted, error)) return false;
        } else if (name == "startTick") {
            if (!parseJsonInt64(value, name, 0, maxTimelineTicks, clip.startTick, error))
                return false;
        } else if (name == "lengthTicks") {
            if (!parseJsonInt64(value, name, 1, maxTimelineTicks, clip.lengthTicks, error))
                return false;
        } else if (name == "loopLengthTicks") {
            if (value.isVoid()) {
                clip.loopLengthTicks.reset();
            } else {
                std::int64_t ticks = 0;
                if (!parseJsonInt64(value, name, 1, maxTimelineTicks, ticks, error)) return false;
                clip.loopLengthTicks = ticks;
            }
        } else if (name == "notes") {
            if (!parseMidiNoteArray(value, name, clip.notes, error, true)) return false;
        } else if (name == "sustain") {
            if (!parseSustainEventArray(value, name, clip.sustain, error)) return false;
        } else if (name == "type" || name == "id") {
            error = name + " cannot be changed";
            return false;
        } else if (name == "trackId") {
            error =
                "trackId cannot be changed with PATCH /arrangement/clips/{id}; use the move "
                "endpoint";
            return false;
        } else {
            error = "field \"" + name + "\" is not valid for a midi clip";
            return false;
        }
    }

    if (seen.empty()) {
        error = "clip update must contain at least one field";
        return false;
    }

    if (seen.count("lengthTicks") != 0) {
        if (seen.count("notes") == 0) clip.notes = trimNotesToLength(clip.notes, clip.lengthTicks);
        if (seen.count("sustain") == 0)
            clip.sustain = trimSustainToLength(clip.sustain, clip.lengthTicks);

        if (seen.count("loopLengthTicks") == 0 && clip.loopLengthTicks.has_value() &&
            *clip.loopLengthTicks > clip.lengthTicks)
            clip.loopLengthTicks = clip.lengthTicks;
    }

    return true;
}

bool applyAudioPatch(AudioClip& clip, const juce::var& body, std::string& error) {
    std::set<std::string> seen;
    const auto& properties = body.getDynamicObject()->getProperties();

    for (int index = 0; index < properties.size(); ++index) {
        const auto name = properties.getName(index).toString().toStdString();
        const auto& value = properties.getValueAt(index);

        if (name == "revision") continue;

        if (!rejectFieldAlreadyExists(seen, name, error)) return false;

        if (name == "name") {
            if (!parseJsonString(value, name, clip.name, error)) return false;
        } else if (name == "colour") {
            if (!parseJsonString(value, name, clip.colour, error)) return false;
        } else if (name == "muted") {
            if (!parseJsonBool(value, name, clip.muted, error)) return false;
        } else if (name == "startTick") {
            if (!parseJsonInt64(value, name, 0, maxTimelineTicks, clip.startTick, error))
                return false;
        } else if (name == "lengthTicks") {
            if (!parseJsonInt64(value, name, 1, maxTimelineTicks, clip.lengthTicks, error))
                return false;
        } else if (name == "assetId") {
            if (!parseJsonString(value, name, clip.assetId, error)) return false;
        } else if (name == "sourceOffsetSamples") {
            if (!parseJsonInt64(value, name, 0, maxTimelineTicks, clip.sourceOffsetSamples, error))
                return false;
        } else if (name == "lengthSamples") {
            if (!parseJsonInt64(value, name, 1, maxTimelineTicks, clip.lengthSamples, error))
                return false;
        } else if (name == "recordedSampleRate") {
            if (!parseJsonFiniteNumber(value, name, clip.recordedSampleRate, error)) return false;
        } else if (name == "recordedBpm") {
            if (!parseJsonFiniteNumber(value, name, clip.recordedBpm, error)) return false;
        } else if (name == "gainDb") {
            if (!parseJsonFiniteNumber(value, name, clip.gainDb, error)) return false;
        } else if (name == "fadeInTicks") {
            if (!parseJsonInt64(value, name, 0, maxTimelineTicks, clip.fadeInTicks, error))
                return false;
        } else if (name == "fadeOutTicks") {
            if (!parseJsonInt64(value, name, 0, maxTimelineTicks, clip.fadeOutTicks, error))
                return false;
        } else if (name == "type" || name == "id") {
            error = name + " cannot be changed";
            return false;
        } else if (name == "trackId") {
            error =
                "trackId cannot be changed with PATCH /arrangement/clips/{id}; use the move "
                "endpoint";
            return false;
        } else {
            error = "field \"" + name + "\" is not valid for an audio clip";
            return false;
        }
    }

    if (seen.empty()) {
        error = "clip update must contain at least one field";
        return false;
    }

    return true;
}

}  // namespace

bool updateClip(ArrangementData& data, const std::string& clipId, const juce::var& body,
                std::string& error, int& status) {
    if (!body.isObject()) {
        status = 400;
        error = "request body must be a JSON object";
        return false;
    }

    const auto found = std::find_if(
        data.clips.begin(), data.clips.end(),
        [&clipId](const Clip& clip) { return ihub::arrangement::clipId(clip) == clipId; });

    if (found == data.clips.end()) {
        status = 404;
        error = "clip not found: " + clipId;
        return false;
    }

    if (auto* midi = std::get_if<MidiClip>(&*found)) {
        if (!applyMidiPatch(*midi, body, error)) {
            status = 400;
            return false;
        }
    } else if (auto* audio = std::get_if<AudioClip>(&*found)) {
        if (!applyAudioPatch(*audio, body, error)) {
            status = 400;
            return false;
        }
    }

    error.clear();
    status = 200;
    return true;
}

bool deleteClip(ArrangementData& data, const std::string& clipId, const juce::var& body,
                std::string& error, int& status) {
    if (!body.isObject()) {
        status = 400;
        error = "request body must be a JSON object";
        return false;
    }

    const auto found = std::find_if(
        data.clips.begin(), data.clips.end(),
        [&clipId](const Clip& clip) { return ihub::arrangement::clipId(clip) == clipId; });

    if (found == data.clips.end()) {
        status = 404;
        error = "clip not found: " + clipId;
        return false;
    }

    data.clips.erase(found);
    error.clear();
    status = 200;
    return true;
}

}  // namespace ihub::arrangement
