#include "ArrangementValidation.h"

#include <cmath>
#include <set>
#include <type_traits>

namespace ihub::arrangement {

namespace {

bool fail(std::string& error, const std::string& message) {
    error = message;
    return false;
}

bool validateCommon(const std::string& id, const std::string& trackId, std::int64_t startTick,
                    std::int64_t lengthTicks, const std::string& name, const std::string& colour,
                    std::string& error) {
    if (!isSafeId(id)) return fail(error, "clip id must match [A-Za-z0-9_-]{1,128}");

    if (!isValidTrackId(trackId)) return fail(error, "clip " + id + ": trackId is invalid");

    if (startTick < 0 || startTick > maxTimelineTicks)
        return fail(error, "clip " + id + ": startTick must be between 0 and " +
                               std::to_string(maxTimelineTicks));

    if (lengthTicks < 1 || lengthTicks > maxTimelineTicks)
        return fail(error, "clip " + id + ": lengthTicks must be between 1 and " +
                               std::to_string(maxTimelineTicks));

    if (startTick > maxTimelineTicks - lengthTicks)
        return fail(error, "clip " + id + ": startTick + lengthTicks exceeds the timeline limit");

    if (name.size() > maxNameLength)
        return fail(error, "clip " + id + ": name is longer than " + std::to_string(maxNameLength) +
                               " characters");

    if (!isHexColour(colour))
        return fail(error, "clip " + id + ": colour must be a #rrggbb hex string");

    return true;
}

bool validateMidi(const MidiClip& clip, std::string& error) {
    if (!validateCommon(clip.id, clip.trackId, clip.startTick, clip.lengthTicks, clip.name,
                        clip.colour, error))
        return false;

    if (clip.loopLengthTicks.has_value() &&
        (*clip.loopLengthTicks < 1 || *clip.loopLengthTicks > clip.lengthTicks))
        return fail(error,
                    "clip " + clip.id + ": loopLengthTicks must be between 1 and lengthTicks");

    if (static_cast<int>(clip.notes.size()) > maxNotesPerClip)
        return fail(error, "clip " + clip.id + ": at most " + std::to_string(maxNotesPerClip) +
                               " notes are allowed");

    if (static_cast<int>(clip.sustain.size()) > maxSustainEventsPerClip)
        return fail(error, "clip " + clip.id + ": at most " +
                               std::to_string(maxSustainEventsPerClip) +
                               " sustain events are allowed");

    std::set<std::string> noteIds;

    for (const auto& note : clip.notes) {
        if (!isSafeId(note.id))
            return fail(error, "clip " + clip.id + ": note id must match [A-Za-z0-9_-]{1,128}");

        if (!noteIds.insert(note.id).second)
            return fail(error, "clip " + clip.id + ": duplicate note id " + note.id);

        if (note.startTick < 0 || note.startTick >= clip.lengthTicks)
            return fail(error, "clip " + clip.id + ": note " + note.id +
                                   " startTick must be within clip bounds [0, lengthTicks)");

        if (note.durationTicks < 1 || note.durationTicks > clip.lengthTicks ||
            note.startTick > clip.lengthTicks - note.durationTicks)
            return fail(error, "clip " + clip.id + ": note " + note.id +
                                   " must end within clip bounds (startTick + durationTicks <= "
                                   "lengthTicks)");

        if (note.pitch < 0 || note.pitch > maxPitch)
            return fail(error, "clip " + clip.id + ": note " + note.id +
                                   " pitch must be between 0 and 127");

        if (note.velocity < minVelocity || note.velocity > maxVelocity)
            return fail(error, "clip " + clip.id + ": note " + note.id +
                                   " velocity must be between 1 and 127");

        if (note.channel < 1 || note.channel > maxChannel)
            return fail(error, "clip " + clip.id + ": note " + note.id +
                                   " channel must be between 1 and 16");
    }

    for (const auto& event : clip.sustain) {
        if (event.tick < 0 || event.tick >= clip.lengthTicks)
            return fail(error, "clip " + clip.id +
                                   ": sustain tick must be within clip bounds [0, lengthTicks)");

        if (event.value < 0 || event.value > maxSustainValue)
            return fail(error, "clip " + clip.id + ": sustain value must be between 0 and 127");
    }

    return true;
}

bool validateAudio(const AudioClip& clip, std::string& error) {
    if (!validateCommon(clip.id, clip.trackId, clip.startTick, clip.lengthTicks, clip.name,
                        clip.colour, error))
        return false;

    if (!isValidAssetId(clip.assetId))
        return fail(error, "clip " + clip.id +
                               ": assetId must match [A-Za-z0-9_.-]{1,128} and not be . or ..");

    if (clip.sourceOffsetSamples < 0 || clip.sourceOffsetSamples > maxTimelineTicks)
        return fail(error, "clip " + clip.id + ": sourceOffsetSamples must be between 0 and " +
                               std::to_string(maxTimelineTicks));

    if (clip.lengthSamples < 1 || clip.lengthSamples > maxTimelineTicks)
        return fail(error, "clip " + clip.id + ": lengthSamples must be between 1 and " +
                               std::to_string(maxTimelineTicks));

    if (!std::isfinite(clip.recordedSampleRate) ||
        clip.recordedSampleRate < minRecordedSampleRate ||
        clip.recordedSampleRate > maxRecordedSampleRate)
        return fail(error, "clip " + clip.id +
                               ": recordedSampleRate must be finite and between 1000 and 768000");

    if (!std::isfinite(clip.recordedBpm) || clip.recordedBpm < minRecordedBpm ||
        clip.recordedBpm > maxRecordedBpm)
        return fail(error,
                    "clip " + clip.id + ": recordedBpm must be finite and between 20 and 300");

    if (!std::isfinite(clip.gainDb) || clip.gainDb < minGainDb || clip.gainDb > maxGainDb)
        return fail(error, "clip " + clip.id + ": gainDb must be finite and between -60 and 24");

    if (clip.fadeInTicks < 0 || clip.fadeInTicks > maxTimelineTicks)
        return fail(error, "clip " + clip.id + ": fadeInTicks must be between 0 and " +
                               std::to_string(maxTimelineTicks));

    if (clip.fadeOutTicks < 0 || clip.fadeOutTicks > maxTimelineTicks)
        return fail(error, "clip " + clip.id + ": fadeOutTicks must be between 0 and " +
                               std::to_string(maxTimelineTicks));

    if (clip.fadeInTicks > clip.lengthTicks ||
        clip.fadeOutTicks > clip.lengthTicks - clip.fadeInTicks)
        return fail(error,
                    "clip " + clip.id + ": fadeInTicks + fadeOutTicks must not exceed lengthTicks");

    return true;
}

}  // namespace

bool validateClip(const Clip& clip, std::string& error) {
    return std::visit(
        [&error](const auto& value) {
            using ClipType = std::decay_t<decltype(value)>;

            if constexpr (std::is_same_v<ClipType, MidiClip>)
                return validateMidi(value, error);
            else
                return validateAudio(value, error);
        },
        clip);
}

}  // namespace ihub::arrangement
