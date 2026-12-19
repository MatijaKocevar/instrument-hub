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

bool parseNotes(const juce::var& value, const std::string& name, std::vector<MidiNote>& destination,
                std::string& error) {
    const auto* array = value.getArray();

    if (array == nullptr) {
        error = name + " must be an array";
        return false;
    }

    if (array->size() > maxNotesPerClip) {
        error = name + ": at most " + std::to_string(maxNotesPerClip) + " notes are allowed";
        return false;
    }

    std::vector<MidiNote> notes;
    notes.reserve(static_cast<std::size_t>(array->size()));

    for (int index = 0; index < array->size(); ++index) {
        MidiNote note;

        if (!parseMidiNoteVar(array->getReference(index), name + "[" + std::to_string(index) + "]",
                              note, error, true, true))
            return false;

        notes.push_back(std::move(note));
    }

    destination = std::move(notes);
    return true;
}

bool parseSustain(const juce::var& value, const std::string& name,
                  std::vector<SustainEvent>& destination, std::string& error) {
    const auto* array = value.getArray();

    if (array == nullptr) {
        error = name + " must be an array";
        return false;
    }

    if (array->size() > maxSustainEventsPerClip) {
        error = name + ": at most " + std::to_string(maxSustainEventsPerClip) +
                " sustain events are allowed";
        return false;
    }

    std::vector<SustainEvent> events;
    events.reserve(static_cast<std::size_t>(array->size()));

    for (int index = 0; index < array->size(); ++index) {
        SustainEvent event;

        if (!parseSustainEventVar(array->getReference(index),
                                  name + "[" + std::to_string(index) + "]", event, error, true))
            return false;

        events.push_back(event);
    }

    destination = std::move(events);
    return true;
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
            if (!parseNotes(value, name, clip.notes, error)) return false;
        } else if (name == "sustain") {
            if (!parseSustain(value, name, clip.sustain, error)) return false;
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
