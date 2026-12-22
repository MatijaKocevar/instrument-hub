#include "api/routes/RouteHelpers.h"

#include "arrangement/ClipJson.h"

#include <juce_core/juce_core.h>

namespace Api {

namespace {

juce::var arrangementTrackToVar(const ArrangementTrackState& track) {
    auto trackVar = Routes::makeObject();
    auto* trackObject = trackVar.getDynamicObject();

    trackObject->setProperty("index", track.index);
    trackObject->setProperty("id", juce::String(track.id));
    trackObject->setProperty("name", juce::String(track.name));
    trackObject->setProperty("slot", track.slot);
    trackObject->setProperty("armed", track.armed);
    trackObject->setProperty("monitored", track.monitored);
    trackObject->setProperty("recordMode", juce::String(track.recordMode));
    trackObject->setProperty("overdub", track.overdub);
    trackObject->setProperty("active", track.active);
    trackObject->setProperty("ready", track.ready);
    trackObject->setProperty("warming", track.warming);
    trackObject->setProperty("processing", track.processing);
    trackObject->setProperty("sounding", track.sounding);
    trackObject->setProperty("debugNoteOns", static_cast<juce::int64>(track.debugNoteOns));
    trackObject->setProperty("gain", static_cast<double>(track.gain));
    trackObject->setProperty("error", juce::String(track.error));

    juce::Array<juce::var> activeClips;

    for (const auto& clipId : track.activeClipIds) activeClips.add(juce::String(clipId));

    trackObject->setProperty("activeClipIds", juce::var(activeClips));
    return trackVar;
}

}  // namespace

namespace {

juce::var audioAssetsToVar(const std::vector<ihub::recording::AudioAssetSummary>& assets) {
    juce::Array<juce::var> array;

    for (const auto& asset : assets) array.add(audioAssetSummaryToVar(asset));

    return juce::var(array);
}

}  // namespace

juce::var arrangementToVar(const ArrangementState& arrangement) {
    auto root = Routes::makeObject();
    auto* object = root.getDynamicObject();

    object->setProperty("active", arrangement.active);
    object->setProperty("ready", arrangement.ready);
    object->setProperty("playbackState", juce::String(arrangement.playbackState));
    object->setProperty("playbackError", juce::String(arrangement.playbackError));
    object->setProperty("revision", static_cast<juce::int64>(arrangement.revision));
    object->setProperty("canUndo", arrangement.canUndo);
    object->setProperty("canRedo", arrangement.canRedo);
    object->setProperty("clipCount", arrangement.clipCount);

    juce::Array<juce::var> tracks;

    for (const auto& track : arrangement.tracks) tracks.add(arrangementTrackToVar(track));

    object->setProperty("tracks", juce::var(tracks));
    object->setProperty("audioAssets", audioAssetsToVar(arrangement.audioAssets));
    return root;
}

juce::var arrangementSnapshotToVar(const ArrangementState& summary,
                                   const ihub::arrangement::ArrangementSnapshot& snapshot,
                                   const TransportState& transport) {
    auto root = Routes::makeObject();
    auto* object = root.getDynamicObject();

    object->setProperty("active", summary.active);
    object->setProperty("ready", summary.ready);
    object->setProperty("playbackState", juce::String(summary.playbackState));
    object->setProperty("playbackError", juce::String(summary.playbackError));
    object->setProperty("revision", static_cast<juce::int64>(snapshot.revision));
    object->setProperty("ppqTicksPerQuarterNote", ihub::arrangement::ppqTicksPerQuarterNote);
    object->setProperty("canUndo", snapshot.canUndo);
    object->setProperty("canRedo", snapshot.canRedo);

    auto settings = Routes::makeObject();
    settings.getDynamicObject()->setProperty(
        "snapTicks", static_cast<juce::int64>(snapshot.data.settings.snapTicks));
    settings.getDynamicObject()->setProperty("recordingLatencyCompensationMs",
                                             snapshot.data.settings.recordingLatencyCompensationMs);
    object->setProperty("settings", settings);

    juce::Array<juce::var> tracks;

    for (const auto& track : summary.tracks) tracks.add(arrangementTrackToVar(track));

    object->setProperty("tracks", juce::var(tracks));

    juce::Array<juce::var> clips;

    for (const auto& clip : snapshot.data.clips) clips.add(ihub::arrangement::clipToVar(clip));

    object->setProperty("clips", juce::var(clips));
    object->setProperty("audioAssets", audioAssetsToVar(summary.audioAssets));

    auto transportVar = Routes::makeObject();
    auto* transportObject = transportVar.getDynamicObject();
    auto loop = Routes::makeObject();
    loop.getDynamicObject()->setProperty("enabled", transport.loop.enabled);
    loop.getDynamicObject()->setProperty("startTick",
                                         static_cast<juce::int64>(transport.loop.startTick));
    loop.getDynamicObject()->setProperty("endTick",
                                         static_cast<juce::int64>(transport.loop.endTick));
    transportObject->setProperty("loop", loop);
    auto signature = Routes::makeObject();
    signature.getDynamicObject()->setProperty("numerator", transport.timeSignature.numerator);
    signature.getDynamicObject()->setProperty("denominator", transport.timeSignature.denominator);
    transportObject->setProperty("timeSignature", signature);
    transportObject->setProperty("metronome", transport.metronome);
    transportObject->setProperty("countInBars", transport.countInBars);
    object->setProperty("transport", transportVar);
    return root;
}

}  // namespace Api
