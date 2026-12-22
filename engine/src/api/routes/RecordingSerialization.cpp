#include "api/routes/RouteHelpers.h"

#include "arrangement/ClipJson.h"

#include <juce_core/juce_core.h>

namespace Api {

juce::var audioAssetSummaryToVar(const ihub::recording::AudioAssetSummary& asset) {
    auto root = Routes::makeObject();
    auto* object = root.getDynamicObject();

    object->setProperty("id", juce::String(asset.id));
    object->setProperty("trackId", juce::String(asset.trackId));
    object->setProperty("clipId", juce::String(asset.clipId));
    object->setProperty("projectPath", juce::String(asset.projectPath));
    object->setProperty("wavPath", juce::String(asset.wavPath));
    object->setProperty("peaksPath", juce::String(asset.peaksPath));
    object->setProperty("mediaEntry", juce::String(asset.mediaEntry));
    object->setProperty("format", juce::String(asset.format));
    object->setProperty("recordedSampleRate", asset.recordedSampleRate);
    object->setProperty("recordedBpm", asset.recordedBpm);
    object->setProperty("channels", asset.channels);
    object->setProperty("lengthSamples", static_cast<juce::int64>(asset.lengthSamples));
    object->setProperty("peakBucketFrames", asset.peakBucketFrames);
    object->setProperty("peakCount", asset.peakCount);
    object->setProperty("status", juce::String(asset.status));
    object->setProperty("decodeStatus", juce::String(asset.decodeStatus));
    object->setProperty("playbackSampleRate", asset.playbackSampleRate);
    object->setProperty("error", juce::String(asset.error));
    object->setProperty("createdAtMs", static_cast<juce::int64>(asset.createdAtMs));
    return root;
}

juce::var audioAssetToVar(const ihub::recording::AudioAsset& asset) {
    auto root = audioAssetSummaryToVar(asset.toSummary());
    auto* object = root.getDynamicObject();

    juce::Array<juce::var> peaks;

    for (const auto& peak : asset.peaks) {
        auto item = Routes::makeObject();
        item.getDynamicObject()->setProperty("min", static_cast<double>(peak.minimum));
        item.getDynamicObject()->setProperty("max", static_cast<double>(peak.maximum));
        peaks.add(item);
    }

    object->setProperty("peaks", juce::var(peaks));
    return root;
}

namespace {

juce::var spoolTakeToVar(const ihub::recording::SpoolTake& take) {
    auto root = Routes::makeObject();
    auto* object = root.getDynamicObject();

    object->setProperty("takeId", juce::String(take.takeId));
    object->setProperty("status", juce::String(take.status));
    object->setProperty("projectPath", juce::String(take.projectPath));
    object->setProperty("trackId", juce::String(take.trackId));
    object->setProperty("slot", take.slot);
    object->setProperty("clipId", juce::String(take.clipId));
    object->setProperty("assetId", juce::String(take.assetId));
    object->setProperty("wavPath", juce::String(take.wavPath));
    object->setProperty("peaksPath", juce::String(take.peaksPath));
    object->setProperty("startTick", static_cast<juce::int64>(take.startTick));
    object->setProperty("lengthTicks", static_cast<juce::int64>(take.lengthTicks));
    object->setProperty("lengthSamples", static_cast<juce::int64>(take.lengthSamples));
    object->setProperty("framesCaptured", static_cast<juce::int64>(take.framesCaptured));
    object->setProperty("recordedSampleRate", take.recordedSampleRate);
    object->setProperty("recordedBpm", take.recordedBpm);
    object->setProperty("channels", take.channels);
    object->setProperty("peakBucketFrames", take.peakBucketFrames);
    object->setProperty("droppedFrames", static_cast<juce::int64>(take.droppedFrames));
    object->setProperty("glitch", take.glitch);
    object->setProperty("trimSamples", static_cast<juce::int64>(take.trimSamples));
    object->setProperty("name", juce::String(take.name));
    object->setProperty("colour", juce::String(take.colour));
    object->setProperty("gainDb", take.gainDb);
    object->setProperty("fadeInTicks", static_cast<juce::int64>(take.fadeInTicks));
    object->setProperty("fadeOutTicks", static_cast<juce::int64>(take.fadeOutTicks));
    object->setProperty("muted", take.muted);
    object->setProperty("error", juce::String(take.error));
    object->setProperty("startedAtMs", static_cast<juce::int64>(take.startedAtMs));
    object->setProperty("updatedAtMs", static_cast<juce::int64>(take.updatedAtMs));
    object->setProperty("recoverable", take.recoverable);

    if (!take.clipId.empty() && take.lengthSamples >= 1 && take.lengthTicks >= 1 &&
        !take.assetId.empty()) {
        ihub::arrangement::AudioClip clip;
        clip.id = take.clipId;
        clip.trackId = take.trackId;
        clip.startTick = take.startTick;
        clip.lengthTicks = take.lengthTicks;
        clip.assetId = take.assetId;
        clip.sourceOffsetSamples = 0;
        clip.lengthSamples = take.lengthSamples;
        clip.recordedSampleRate = take.recordedSampleRate;
        clip.recordedBpm = take.recordedBpm;
        clip.gainDb = take.gainDb;
        clip.fadeInTicks = take.fadeInTicks;
        clip.fadeOutTicks = take.fadeOutTicks;
        clip.name = take.name.empty() ? "Audio Take 1" : take.name;
        clip.colour = take.colour.empty() ? ihub::arrangement::defaultClipColour : take.colour;
        clip.muted = take.muted;
        object->setProperty("clip", ihub::arrangement::clipToVar(clip));
    }

    return root;
}

}  // namespace

juce::var spoolStateToVar(const ihub::recording::SpoolState& spool) {
    auto root = Routes::makeObject();
    auto* object = root.getDynamicObject();

    object->setProperty("projectPath", juce::String(spool.projectPath));
    object->setProperty("directory", juce::String(spool.directory));
    object->setProperty("journalPath", juce::String(spool.journalPath));
    object->setProperty("journalExists", spool.journalExists);

    juce::Array<juce::var> takes;

    for (const auto& take : spool.takes) takes.add(spoolTakeToVar(take));

    object->setProperty("takes", juce::var(takes));
    object->setProperty("recoverableTakes", spool.recoverableTakes);
    return root;
}

juce::var recordingToVar(const RecordingState& recording) {
    auto root = Routes::makeObject();
    auto* object = root.getDynamicObject();

    object->setProperty("state", juce::String(recording.state));
    object->setProperty("error", juce::String(recording.error));
    object->setProperty("active", recording.active);
    object->setProperty("recording", recording.recording);
    object->setProperty("countingIn", recording.countingIn);
    object->setProperty("finalizing", recording.finalizing);
    object->setProperty("glitch", recording.glitch);
    object->setProperty("droppedAudioFrames",
                        static_cast<juce::int64>(recording.droppedAudioFrames));
    object->setProperty("startTick", static_cast<juce::int64>(recording.startTick));
    object->setProperty("currentTick", static_cast<juce::int64>(recording.currentTick));
    object->setProperty("lengthTicks", static_cast<juce::int64>(recording.lengthTicks));
    object->setProperty("loopEnabled", recording.loopEnabled);
    object->setProperty("loopStartTick", static_cast<juce::int64>(recording.loopStartTick));
    object->setProperty("loopEndTick", static_cast<juce::int64>(recording.loopEndTick));
    object->setProperty("countInBarsRemaining", recording.countInBarsRemaining);
    object->setProperty("countInBeatsRemaining", recording.countInBeatsRemaining);
    object->setProperty("overflow", recording.overflow);
    object->setProperty("spoolDirectory", juce::String(recording.spoolDirectory));
    object->setProperty("spoolJournalPath", juce::String(recording.spoolJournalPath));
    object->setProperty("recoverableTakes", recording.recoverableTakes);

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

    for (const auto& trackId : recording.armedTrackIds) armedTracks.add(juce::String(trackId));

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
        trackObject->setProperty("clipLengthTicks",
                                 static_cast<juce::int64>(track.clipLengthTicks));
        trackObject->setProperty("liveLengthTicks",
                                 static_cast<juce::int64>(track.liveLengthTicks));
        trackObject->setProperty("noteCount", static_cast<juce::int64>(track.noteCount));
        trackObject->setProperty("sustainCount", static_cast<juce::int64>(track.sustainCount));
        trackObject->setProperty("overflow", track.overflow);
        trackObject->setProperty("droppedEvents", static_cast<juce::int64>(track.droppedEvents));
        trackObject->setProperty("audioFramesCaptured",
                                 static_cast<juce::int64>(track.audioFramesCaptured));
        trackObject->setProperty("audioFramesWritten",
                                 static_cast<juce::int64>(track.audioFramesWritten));
        trackObject->setProperty("audioLengthSamples",
                                 static_cast<juce::int64>(track.audioLengthSamples));
        trackObject->setProperty("audioLevel", static_cast<double>(track.audioLevel));
        trackObject->setProperty("audioDroppedFrames",
                                 static_cast<juce::int64>(track.audioDroppedFrames));
        trackObject->setProperty("audioGlitch", track.audioGlitch);
        trackObject->setProperty("assetId", juce::String(track.assetId));
        trackObject->setProperty("preview", ihub::arrangement::clipToVar(track.preview));
        tracks.add(trackVar);
    }

    object->setProperty("tracks", juce::var(tracks));

    juce::Array<juce::var> finalized;

    for (const auto& clip : recording.finalizedClips)
        finalized.add(ihub::arrangement::clipToVar(clip));

    object->setProperty("finalizedClips", juce::var(finalized));

    juce::Array<juce::var> finalizedAssets;

    for (const auto& asset : recording.finalizedAssets)
        finalizedAssets.add(audioAssetSummaryToVar(asset));

    object->setProperty("finalizedAssets", juce::var(finalizedAssets));
    object->setProperty("finalizedRevision", static_cast<juce::int64>(recording.finalizedRevision));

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
    summaryObject->setProperty("clipCount", static_cast<int>(arrangement.data.clips.size()));
    object->setProperty("arrangement", summary);

    return root;
}

}  // namespace Api
