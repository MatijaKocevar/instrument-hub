#include "ClipJson.h"

#include "ArrangementJsonFields.h"

#include <set>

namespace ihub::arrangement {

namespace {

std::string makeGeneratedId(const char* prefix) {
    return std::string(prefix) + juce::Uuid().toString().toStdString();
}

const juce::var* findProperty(const juce::var& object, const char* key) {
    auto* dynamic = object.getDynamicObject();
    return dynamic == nullptr ? nullptr : dynamic->getProperties().getVarPointer(key);
}

bool rejectUnknown(const juce::var& object, const std::string& context,
                   const std::set<std::string>& allowed, std::string& error) {
    const auto& properties = object.getDynamicObject()->getProperties();

    for (int index = 0; index < properties.size(); ++index) {
        const auto name = properties.getName(index).toString().toStdString();

        if (allowed.find(name) == allowed.end()) {
            error = context + ": unknown field \"" + name + "\"";
            return false;
        }
    }

    return true;
}

}  // namespace

juce::var midiNoteToVar(const MidiNote& note) {
    auto value = makeJsonObject();
    auto* object = value.getDynamicObject();

    object->setProperty("id", juce::String(note.id));
    object->setProperty("startTick", static_cast<juce::int64>(note.startTick));
    object->setProperty("durationTicks", static_cast<juce::int64>(note.durationTicks));
    object->setProperty("pitch", note.pitch);
    object->setProperty("velocity", note.velocity);
    object->setProperty("channel", note.channel);
    return value;
}

juce::var sustainEventToVar(const SustainEvent& event) {
    auto value = makeJsonObject();
    auto* object = value.getDynamicObject();

    object->setProperty("tick", static_cast<juce::int64>(event.tick));
    object->setProperty("value", event.value);
    return value;
}

juce::var clipToVar(const Clip& clip) {
    auto value = makeJsonObject();
    auto* object = value.getDynamicObject();

    if (const auto* midi = std::get_if<MidiClip>(&clip)) {
        object->setProperty("id", juce::String(midi->id));
        object->setProperty("type", "midi");
        object->setProperty("trackId", juce::String(midi->trackId));
        object->setProperty("startTick", static_cast<juce::int64>(midi->startTick));
        object->setProperty("lengthTicks", static_cast<juce::int64>(midi->lengthTicks));

        if (midi->loopLengthTicks.has_value())
            object->setProperty("loopLengthTicks",
                                static_cast<juce::int64>(*midi->loopLengthTicks));

        object->setProperty("name", juce::String(midi->name));
        object->setProperty("colour", juce::String(midi->colour));
        object->setProperty("muted", midi->muted);

        juce::Array<juce::var> notes;

        for (const auto& note : midi->notes) notes.add(midiNoteToVar(note));

        object->setProperty("notes", juce::var(notes));

        juce::Array<juce::var> sustain;

        for (const auto& event : midi->sustain) sustain.add(sustainEventToVar(event));

        object->setProperty("sustain", juce::var(sustain));
        return value;
    }

    const auto& audio = std::get<AudioClip>(clip);
    object->setProperty("id", juce::String(audio.id));
    object->setProperty("type", "audio");
    object->setProperty("trackId", juce::String(audio.trackId));
    object->setProperty("startTick", static_cast<juce::int64>(audio.startTick));
    object->setProperty("lengthTicks", static_cast<juce::int64>(audio.lengthTicks));
    object->setProperty("assetId", juce::String(audio.assetId));
    object->setProperty("sourceOffsetSamples", static_cast<juce::int64>(audio.sourceOffsetSamples));
    object->setProperty("lengthSamples", static_cast<juce::int64>(audio.lengthSamples));
    object->setProperty("recordedSampleRate", audio.recordedSampleRate);
    object->setProperty("recordedBpm", audio.recordedBpm);
    object->setProperty("gainDb", audio.gainDb);
    object->setProperty("fadeInTicks", static_cast<juce::int64>(audio.fadeInTicks));
    object->setProperty("fadeOutTicks", static_cast<juce::int64>(audio.fadeOutTicks));
    object->setProperty("name", juce::String(audio.name));
    object->setProperty("colour", juce::String(audio.colour));
    object->setProperty("muted", audio.muted);
    return value;
}

bool parseMidiNoteArray(const juce::var& value, const std::string& context,
                        std::vector<MidiNote>& destination, std::string& error,
                        bool generateMissingIds) {
    const auto* array = value.getArray();

    if (array == nullptr) {
        error = context + ": expected an array";
        return false;
    }

    if (array->size() > maxNotesPerClip) {
        error = context + ": at most " + std::to_string(maxNotesPerClip) + " notes are allowed";
        return false;
    }

    std::vector<MidiNote> notes;
    notes.reserve(static_cast<std::size_t>(array->size()));

    for (int index = 0; index < array->size(); ++index) {
        MidiNote note;

        if (!parseMidiNoteVar(array->getReference(index),
                              context + "[" + std::to_string(index) + "]", note, error,
                              generateMissingIds, true))
            return false;

        notes.push_back(std::move(note));
    }

    destination = std::move(notes);
    return true;
}

bool parseSustainEventArray(const juce::var& value, const std::string& context,
                            std::vector<SustainEvent>& destination, std::string& error) {
    const auto* array = value.getArray();

    if (array == nullptr) {
        error = context + ": expected an array";
        return false;
    }

    if (array->size() > maxSustainEventsPerClip) {
        error = context + ": at most " + std::to_string(maxSustainEventsPerClip) +
                " sustain events are allowed";
        return false;
    }

    std::vector<SustainEvent> events;
    events.reserve(static_cast<std::size_t>(array->size()));

    for (int index = 0; index < array->size(); ++index) {
        SustainEvent event;

        if (!parseSustainEventVar(array->getReference(index),
                                  context + "[" + std::to_string(index) + "]", event, error, true))
            return false;

        events.push_back(std::move(event));
    }

    destination = std::move(events);
    return true;
}

bool parseMidiNoteVar(const juce::var& value, const std::string& context, MidiNote& destination,
                      std::string& error, bool generateMissingId, bool rejectUnknownFields) {
    if (!value.isObject()) {
        error = context + ": expected an object";
        return false;
    }

    if (rejectUnknownFields &&
        !rejectUnknown(value, context,
                       {"id", "startTick", "durationTicks", "pitch", "velocity", "channel"}, error))
        return false;

    MidiNote note;

    if (const auto* id = findProperty(value, "id")) {
        if (!parseJsonString(*id, context + ".id", note.id, error)) return false;
    } else if (generateMissingId) {
        note.id = makeGeneratedId("note-");
    } else {
        error = context + ": missing \"id\"";
        return false;
    }

    const auto* start = findProperty(value, "startTick");

    if (start == nullptr) {
        error = context + ": missing \"startTick\"";
        return false;
    }

    if (!parseJsonInt64(*start, context + ".startTick", 0, maxTimelineTicks, note.startTick, error))
        return false;

    const auto* duration = findProperty(value, "durationTicks");

    if (duration == nullptr) {
        error = context + ": missing \"durationTicks\"";
        return false;
    }

    if (!parseJsonInt64(*duration, context + ".durationTicks", 1, maxTimelineTicks,
                        note.durationTicks, error))
        return false;

    const auto* pitch = findProperty(value, "pitch");

    if (pitch == nullptr) {
        error = context + ": missing \"pitch\"";
        return false;
    }

    if (!parseJsonInt(*pitch, context + ".pitch", 0, maxPitch, note.pitch, error)) return false;

    if (const auto* velocity = findProperty(value, "velocity")) {
        if (!parseJsonInt(*velocity, context + ".velocity", minVelocity, maxVelocity, note.velocity,
                          error))
            return false;
    }

    if (const auto* channel = findProperty(value, "channel")) {
        if (!parseJsonInt(*channel, context + ".channel", 1, maxChannel, note.channel, error))
            return false;
    }

    destination = std::move(note);
    return true;
}

bool parseSustainEventVar(const juce::var& value, const std::string& context,
                          SustainEvent& destination, std::string& error, bool rejectUnknownFields) {
    if (!value.isObject()) {
        error = context + ": expected an object";
        return false;
    }

    if (rejectUnknownFields && !rejectUnknown(value, context, {"tick", "value"}, error)) {
        return false;
    }

    SustainEvent event;
    const auto* tick = findProperty(value, "tick");
    const auto* sustainValue = findProperty(value, "value");

    if (tick == nullptr || sustainValue == nullptr) {
        error = context + ": sustain event needs \"tick\" and \"value\"";
        return false;
    }

    if (!parseJsonInt64(*tick, context + ".tick", 0, maxTimelineTicks, event.tick, error)) {
        return false;
    }

    if (!parseJsonInt(*sustainValue, context + ".value", 0, maxSustainValue, event.value, error)) {
        return false;
    }

    destination = event;
    return true;
}

bool parseClipVar(const juce::var& value, const std::string& context, Clip& destination,
                  std::string& error, bool generateMissingIds, bool rejectUnknownFields) {
    if (!value.isObject()) {
        error = context + ": expected an object";
        return false;
    }

    const auto* typeProperty = findProperty(value, "type");

    if (typeProperty == nullptr || !typeProperty->isString()) {
        error = context + ": missing \"type\" (\"midi\" or \"audio\")";
        return false;
    }

    const auto type = typeProperty->toString().toStdString();

    if (type != "midi" && type != "audio") {
        error = context + ": unknown clip type \"" + type + "\"";
        return false;
    }

    std::set<std::string> allowed{"id",          "type", "trackId", "startTick",
                                  "lengthTicks", "name", "colour",  "muted"};

    if (type == "midi") {
        allowed.insert({"loopLengthTicks", "notes", "sustain"});
    } else {
        allowed.insert({"assetId", "sourceOffsetSamples", "lengthSamples", "recordedSampleRate",
                        "recordedBpm", "gainDb", "fadeInTicks", "fadeOutTicks"});
    }

    if (rejectUnknownFields && !rejectUnknown(value, context, allowed, error)) return false;

    std::string id;

    if (const auto* idProperty = findProperty(value, "id")) {
        if (!parseJsonString(*idProperty, context + ".id", id, error)) return false;
    } else if (generateMissingIds) {
        id = makeGeneratedId("clip-");
    } else {
        error = context + ": missing \"id\"";
        return false;
    }

    const auto* trackProperty = findProperty(value, "trackId");

    if (trackProperty == nullptr) {
        error = context + ": missing \"trackId\"";
        return false;
    }

    std::string trackId;

    if (!parseJsonString(*trackProperty, context + ".trackId", trackId, error)) return false;

    const auto* startProperty = findProperty(value, "startTick");
    const auto* lengthProperty = findProperty(value, "lengthTicks");

    if (startProperty == nullptr || lengthProperty == nullptr) {
        error = context + ": clip needs \"startTick\" and \"lengthTicks\"";
        return false;
    }

    std::int64_t startTick = 0;

    if (!parseJsonInt64(*startProperty, context + ".startTick", 0, maxTimelineTicks, startTick,
                        error))
        return false;

    std::int64_t lengthTicks = 0;

    if (!parseJsonInt64(*lengthProperty, context + ".lengthTicks", 1, maxTimelineTicks, lengthTicks,
                        error))
        return false;

    std::string name = type == "midi" ? "MIDI Clip" : "Audio Clip";
    std::string colour = defaultClipColour;
    bool muted = false;

    if (const auto* nameProperty = findProperty(value, "name")) {
        if (!parseJsonString(*nameProperty, context + ".name", name, error)) return false;
    }

    if (const auto* colourProperty = findProperty(value, "colour")) {
        if (!parseJsonString(*colourProperty, context + ".colour", colour, error)) return false;
    }

    if (const auto* mutedProperty = findProperty(value, "muted")) {
        if (!parseJsonBool(*mutedProperty, context + ".muted", muted, error)) return false;
    }

    if (type == "midi") {
        MidiClip clip;
        clip.id = std::move(id);
        clip.trackId = std::move(trackId);
        clip.startTick = startTick;
        clip.lengthTicks = lengthTicks;
        clip.name = std::move(name);
        clip.colour = std::move(colour);
        clip.muted = muted;

        if (const auto* loopProperty = findProperty(value, "loopLengthTicks");
            loopProperty != nullptr && !loopProperty->isVoid()) {
            std::int64_t loopTicks = 0;

            if (!parseJsonInt64(*loopProperty, context + ".loopLengthTicks", 1, maxTimelineTicks,
                                loopTicks, error))
                return false;

            clip.loopLengthTicks = loopTicks;
        }

        if (const auto* notesProperty = findProperty(value, "notes")) {
            if (!parseMidiNoteArray(*notesProperty, context + ".notes", clip.notes, error,
                                    generateMissingIds))
                return false;
        }

        if (const auto* sustainProperty = findProperty(value, "sustain")) {
            if (!parseSustainEventArray(*sustainProperty, context + ".sustain", clip.sustain,
                                        error))
                return false;
        }

        destination = std::move(clip);
        return true;
    }

    AudioClip clip;
    clip.id = std::move(id);
    clip.trackId = std::move(trackId);
    clip.startTick = startTick;
    clip.lengthTicks = lengthTicks;
    clip.name = std::move(name);
    clip.colour = std::move(colour);
    clip.muted = muted;

    const auto requireString = [&](const char* key, std::string& out) {
        const auto* property = findProperty(value, key);
        if (property == nullptr) {
            error = context + ": missing \"" + key + "\"";
            return false;
        }
        return parseJsonString(*property, context + "." + key, out, error);
    };

    const auto requireInt = [&](const char* key, std::int64_t minimum, std::int64_t& out) {
        const auto* property = findProperty(value, key);
        if (property == nullptr) {
            error = context + ": missing \"" + key + "\"";
            return false;
        }
        return parseJsonInt64(*property, context + "." + key, minimum, maxTimelineTicks, out,
                              error);
    };

    const auto requireNumber = [&](const char* key, double& out) {
        const auto* property = findProperty(value, key);
        if (property == nullptr) {
            error = context + ": missing \"" + key + "\"";
            return false;
        }
        return parseJsonFiniteNumber(*property, context + "." + key, out, error);
    };

    if (!requireString("assetId", clip.assetId)) return false;

    if (const auto* valueProperty = findProperty(value, "sourceOffsetSamples")) {
        if (!parseJsonInt64(*valueProperty, context + ".sourceOffsetSamples", 0, maxTimelineTicks,
                            clip.sourceOffsetSamples, error))
            return false;
    }

    if (!requireInt("lengthSamples", 1, clip.lengthSamples)) return false;
    if (!requireNumber("recordedSampleRate", clip.recordedSampleRate)) return false;
    if (!requireNumber("recordedBpm", clip.recordedBpm)) return false;

    if (const auto* gainProperty = findProperty(value, "gainDb")) {
        if (!parseJsonFiniteNumber(*gainProperty, context + ".gainDb", clip.gainDb, error))
            return false;
    }

    if (const auto* fadeInProperty = findProperty(value, "fadeInTicks")) {
        if (!parseJsonInt64(*fadeInProperty, context + ".fadeInTicks", 0, maxTimelineTicks,
                            clip.fadeInTicks, error))
            return false;
    }

    if (const auto* fadeOutProperty = findProperty(value, "fadeOutTicks")) {
        if (!parseJsonInt64(*fadeOutProperty, context + ".fadeOutTicks", 0, maxTimelineTicks,
                            clip.fadeOutTicks, error))
            return false;
    }

    destination = std::move(clip);
    return true;
}

}  // namespace ihub::arrangement
