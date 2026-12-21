#include "api/routes/RouteHelpers.h"

#include "arrangement/ClipJson.h"

#include <juce_core/juce_core.h>

namespace Api {

juce::var recordingToVar(const RecordingState& recording) {
    auto root = Routes::makeObject();
    auto* object = root.getDynamicObject();

    object->setProperty("state", juce::String(recording.state));
    object->setProperty("error", juce::String(recording.error));
    object->setProperty("active", recording.active);
    object->setProperty("recording", recording.recording);
    object->setProperty("countingIn", recording.countingIn);
    object->setProperty("startTick", static_cast<juce::int64>(recording.startTick));
    object->setProperty("currentTick", static_cast<juce::int64>(recording.currentTick));
    object->setProperty("lengthTicks", static_cast<juce::int64>(recording.lengthTicks));
    object->setProperty("loopEnabled", recording.loopEnabled);
    object->setProperty("loopStartTick", static_cast<juce::int64>(recording.loopStartTick));
    object->setProperty("loopEndTick", static_cast<juce::int64>(recording.loopEndTick));
    object->setProperty("countInBarsRemaining", recording.countInBarsRemaining);
    object->setProperty("countInBeatsRemaining", recording.countInBeatsRemaining);
    object->setProperty("overflow", recording.overflow);

    auto latency = Routes::makeObject();
    auto* latencyObject = latency.getDynamicObject();
    latencyObject->setProperty("rule", juce::String(recording.latency.rule));
    latencyObject->setProperty("automaticSamples", recording.latency.automaticSamples);
    latencyObject->setProperty("configuredMs", recording.latency.configuredMs);
    latencyObject->setProperty("configuredSamples", recording.latency.configuredSamples);
    latencyObject->setProperty("totalSamples", recording.latency.totalSamples);
    latencyObject->setProperty("totalMs", recording.latency.totalMs);
    object->setProperty("latency", latency);

    juce::Array<juce::var> armedTracks;

    for (const auto& trackId : recording.armedTrackIds)
        armedTracks.add(juce::String(trackId));

    object->setProperty("armedTrackIds", juce::var(armedTracks));

    juce::Array<juce::var> tracks;

    for (const auto& track : recording.tracks) {
        auto trackVar = Routes::makeObject();
        auto* trackObject = trackVar.getDynamicObject();
        trackObject->setProperty("trackId", juce::String(track.trackId));
        trackObject->setProperty("slot", track.slot);
        trackObject->setProperty("state", juce::String(track.state));
        trackObject->setProperty("armed", track.armed);
        trackObject->setProperty("recordMode", juce::String(track.recordMode));
        trackObject->setProperty("overdub", track.overdub);
        trackObject->setProperty("recordStartTick",
                                 static_cast<juce::int64>(track.recordStartTick));
        trackObject->setProperty("clipStartTick", static_cast<juce::int64>(track.clipStartTick));
        trackObject->setProperty("clipLengthTicks", static_cast<juce::int64>(track.clipLengthTicks));
        trackObject->setProperty("liveLengthTicks", static_cast<juce::int64>(track.liveLengthTicks));
        trackObject->setProperty("noteCount", static_cast<juce::int64>(track.noteCount));
        trackObject->setProperty("sustainCount", static_cast<juce::int64>(track.sustainCount));
        trackObject->setProperty("overflow", track.overflow);
        trackObject->setProperty("droppedEvents", static_cast<juce::int64>(track.droppedEvents));
        trackObject->setProperty("preview", ihub::arrangement::clipToVar(track.preview));
        tracks.add(trackVar);
    }

    object->setProperty("tracks", juce::var(tracks));

    juce::Array<juce::var> finalized;

    for (const auto& clip : recording.finalizedClips)
        finalized.add(ihub::arrangement::clipToVar(clip));

    object->setProperty("finalizedClips", juce::var(finalized));
    object->setProperty("finalizedRevision",
                        static_cast<juce::int64>(recording.finalizedRevision));

    return root;
}

juce::var recordingActionToVar(const RecordingState& recording, const TransportState& transport,
                               const ihub::arrangement::ArrangementSnapshot& arrangement) {
    auto root = Routes::makeObject();
    auto* object = root.getDynamicObject();

    object->setProperty("recording", recordingToVar(recording));
    object->setProperty("transport", transportToVar(transport));

    auto summary = Routes::makeObject();
    auto* summaryObject = summary.getDynamicObject();
    summaryObject->setProperty("revision", static_cast<juce::int64>(arrangement.revision));
    summaryObject->setProperty("canUndo", arrangement.canUndo);
    summaryObject->setProperty("canRedo", arrangement.canRedo);
    summaryObject->setProperty("clipCount",
                               static_cast<int>(arrangement.data.clips.size()));
    object->setProperty("arrangement", summary);

    return root;
}

}  // namespace Api
