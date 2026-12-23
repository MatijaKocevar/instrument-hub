#include "Session.h"

#include "recording/SpoolPaths.h"

#include <algorithm>
#include <cmath>
#include <cstdint>

namespace ihub {

namespace {

std::int64_t ticksForSamples(std::int64_t samples, double sampleRate, double bpm) {
    if (samples <= 0 || sampleRate <= 0.0 || bpm <= 0.0) return 0;

    const double ticks = static_cast<double>(samples) / sampleRate * (bpm / 60.0) * 960.0;

    if (!std::isfinite(ticks) || ticks < 1.0) return 1;

    return static_cast<std::int64_t>(std::llround(ticks));
}

}  // namespace

recording::LivePreview Session::getLiveRecordingPreview() {
    const auto snapshot = getTransport().snapshot();
    recording::LivePreview preview;
    const std::lock_guard<std::mutex> lock(recordingMutex);
    const bool active = recordingActiveFlag.load(std::memory_order_acquire);
    const bool finalizing = recordingFinalizing.load(std::memory_order_acquire);

    if (active) drainRecordingCaptureLocked();

    preview.active = active || finalizing;
    preview.countingIn = active && snapshot.countingIn;
    preview.recording = active && !snapshot.countingIn && snapshot.playing;
    preview.finalizing = finalizing;
    preview.currentTick = snapshot.positionTicks;

    if (!recordingError.empty()) {
        preview.state = "error";
    } else if (finalizing) {
        preview.state = "finalizing";
    } else if (active) {
        preview.state = snapshot.countingIn ? "count-in" : "recording";
    } else {
        preview.state = "idle";
    }

    if (!preview.active) return preview;

    preview.loopEnabled = recordingSetup.loopEnabled;
    preview.startTick = recordingSetup.startTick;
    preview.loopStartTick = recordingSetup.loopStartTick;
    preview.loopEndTick = recordingSetup.loopEndTick;

    if (preview.loopEnabled && preview.loopEndTick > preview.loopStartTick) {
        preview.lengthTicks = preview.loopEndTick - preview.loopStartTick;
    } else {
        preview.lengthTicks =
            std::max<std::int64_t>(0, snapshot.positionTicks - preview.startTick);
    }

    if (!recordingRecorder.isBegun()) return preview;

    const auto previews = recordingRecorder.previews(snapshot.positionTicks);
    preview.tracks.reserve(previews.size());

    for (const auto& source : previews) {
        recording::LiveTrack track;
        track.trackId = source.trackId;
        track.slot = source.slot;
        track.overdub = source.overdub;
        track.clipStartTick = source.clip.startTick;
        track.clipLengthTicks = std::max<std::int64_t>(1, source.clip.lengthTicks);
        track.liveLengthTicks =
            preview.loopEnabled
                ? track.clipLengthTicks
                : std::max<std::int64_t>(0, snapshot.positionTicks - track.clipStartTick);
        track.loopLengthTicks = source.clip.loopLengthTicks.value_or(0);
        track.notes.reserve(source.clip.notes.size());

        for (const auto& note : source.clip.notes) {
            recording::LiveNote converted;
            converted.id = note.id;
            converted.startTick = note.startTick;
            converted.durationTicks = note.durationTicks;
            converted.pitch = note.pitch;
            converted.velocity = note.velocity;
            converted.channel = note.channel;
            track.notes.push_back(std::move(converted));
        }

        preview.tracks.push_back(std::move(track));
    }

    return preview;
}

recording::Status Session::getRecordingStatus() {
    const auto domain = arrangementModel.snapshot();
    const auto entries = arrangementTrackEntries();
    const auto snapshot = getTransport().snapshot();

    std::vector<std::string> armedIds;
    struct ArmedTrack {
        arrangement::TrackArrangement track;
        int slot = -1;
    };
    std::vector<ArmedTrack> armedTracks;

    for (const auto& track : domain.data.tracks) {
        if (!track.armed) continue;

        armedIds.push_back(track.id);
        const auto entry = std::find_if(
            entries.begin(), entries.end(),
            [&track](const ArrangementTrackEntry& candidate) { return candidate.id == track.id; });
        armedTracks.push_back(ArmedTrack{track, entry != entries.end() ? entry->slot : -1});
    }

    recording::Status status;
    std::lock_guard<std::mutex> lock(recordingMutex);
    const bool active = recordingActiveFlag.load(std::memory_order_acquire);
    const bool finalizing = recordingFinalizing.load(std::memory_order_acquire);

    if (active) drainRecordingCaptureLocked();

    status.error = recordingError;
    status.active = active || finalizing;
    status.countingIn = active && snapshot.countingIn;
    status.recording = active && !snapshot.countingIn && snapshot.playing;
    status.finalizing = finalizing;
    status.glitch = false;
    status.droppedAudioFrames = 0;
    status.currentTick = snapshot.positionTicks;
    status.countInBarsRemaining = snapshot.countInBarsRemaining;
    status.countInBeatsRemaining = snapshot.countInBeatsRemaining;
    status.loopEnabled =
        (active || finalizing) ? recordingSetup.loopEnabled : snapshot.loop.enabled;
    status.loopStartTick =
        (active || finalizing) ? recordingSetup.loopStartTick : snapshot.loop.startTick;
    status.loopEndTick =
        (active || finalizing) ? recordingSetup.loopEndTick : snapshot.loop.endTick;
    status.latency =
        (active || finalizing)
            ? recordingLatency
            : makeLatencyCompensation(domain.data.settings.recordingLatencyCompensationMs);
    status.armedTrackIds = (active || finalizing) ? recordingArmedTrackIds : armedIds;
    status.finalizedClips = recordingFinalizedClips;
    status.finalizedAssets = recordingFinalizedAssets;
    status.finalizedRevision = recordingFinalizedRevision;

    if (!recordingError.empty()) {
        status.state = "error";
    } else if (finalizing) {
        status.state = "finalizing";
    } else if (active) {
        status.state = snapshot.countingIn ? "count-in" : "recording";
    } else if (!armedIds.empty()) {
        status.state = "armed";
    } else {
        status.state = "idle";
    }

    if (active || finalizing) {
        status.startTick = recordingSetup.startTick;

        if (status.loopEnabled && status.loopEndTick > status.loopStartTick) {
            status.lengthTicks = status.loopEndTick - status.loopStartTick;
        } else if (active) {
            status.lengthTicks =
                std::max<std::int64_t>(0, snapshot.positionTicks - status.startTick);
        }
    }

    {
        const auto activeTakeIds = activeAudioTakeIdsLocked();
        const std::lock_guard<std::mutex> spoolLock(spoolMutex);
        const juce::File directory = spoolDirectoryPath.empty()
                                         ? recording::spoolDirectoryForProject({})
                                         : juce::File(juce::String(spoolDirectoryPath));
        const auto spool = recording::buildSpoolState(directory, projectPath, spoolJournal,
                                                      spoolJournalExists, activeTakeIds);
        status.spoolDirectory = spool.directory;
        status.spoolJournalPath = spool.journalPath;
        status.recoverableTakes = spool.recoverableTakes;
    }

    const auto previews = recordingRecorder.isBegun()
                              ? recordingRecorder.previews(status.currentTick)
                              : std::vector<recording::TrackPreview>{};

    const auto trackStateFor = [&](bool armed) {
        if (!recordingError.empty()) return std::string("error");
        if (finalizing) return std::string("finalizing");
        if (active) return snapshot.countingIn ? std::string("count-in") : std::string("recording");
        if (armed) return std::string("armed");
        return std::string("idle");
    };

    for (const auto& item : armedTracks) {
        recording::TrackStatus trackStatus;
        trackStatus.trackId = item.track.id;
        trackStatus.slot = item.slot;
        trackStatus.armed = true;
        trackStatus.recordMode = arrangement::toString(item.track.recordMode);
        trackStatus.overdub = item.track.overdub;
        trackStatus.state = trackStateFor(true);
        trackStatus.recordStartTick = active || finalizing ? recordingSetup.startTick : 0;
        trackStatus.preview.trackId = item.track.id;
        trackStatus.preview.id = "preview-" + std::to_string(std::max(0, item.slot));
        trackStatus.preview.name = "Take 1";
        trackStatus.preview.colour = arrangement::defaultClipColour;
        trackStatus.preview.startTick = 0;
        trackStatus.preview.lengthTicks = 1;

        if (item.track.recordMode == arrangement::RecordMode::audio) {
            recording::AudioTakeWriter* writer = nullptr;

            for (const auto& candidate : audioWriters) {
                if (candidate != nullptr && candidate->getSetup().trackId == item.track.id) {
                    writer = candidate.get();
                    break;
                }
            }

            if (writer != nullptr) {
                const auto& setup = writer->getSetup();
                trackStatus.audioFramesCaptured = writer->capturedFrames();
                trackStatus.audioFramesWritten = writer->writtenFrames();
                trackStatus.audioLengthSamples = writer->writtenFrames();
                trackStatus.audioLevel = writer->levelPeak();
                trackStatus.audioDroppedFrames =
                    std::max(writer->droppedFrames(), audioCaptureBank.droppedFrames(item.slot));
                trackStatus.audioGlitch = trackStatus.audioDroppedFrames > 0;
                trackStatus.assetId = setup.assetId;
                trackStatus.clipStartTick = std::max<std::int64_t>(0, writer->currentStartTick());
                trackStatus.liveLengthTicks =
                    ticksForSamples(writer->writtenFrames(), setup.sampleRate, setup.bpm);
                trackStatus.clipLengthTicks =
                    std::max<std::int64_t>(1, trackStatus.liveLengthTicks);
            } else {
                const auto finalized = std::find_if(
                    recordingFinalizedClips.begin(), recordingFinalizedClips.end(),
                    [&item](const arrangement::Clip& candidate) {
                        if (!arrangement::isAudioClip(candidate)) return false;

                        const auto& audio = std::get<arrangement::AudioClip>(candidate);
                        return audio.trackId == item.track.id;
                    });

                if (finalized != recordingFinalizedClips.end()) {
                    const auto& audio = std::get<arrangement::AudioClip>(*finalized);
                    trackStatus.assetId = audio.assetId;
                    trackStatus.audioLengthSamples = audio.lengthSamples;
                    trackStatus.audioFramesWritten = audio.lengthSamples;
                    trackStatus.audioFramesCaptured = audio.lengthSamples;
                    trackStatus.clipStartTick = audio.startTick;
                    trackStatus.clipLengthTicks = audio.lengthTicks;
                    trackStatus.liveLengthTicks = audio.lengthTicks;
                }
            }

            trackStatus.preview.startTick = trackStatus.clipStartTick;
            trackStatus.preview.lengthTicks =
                std::max<std::int64_t>(1, trackStatus.clipLengthTicks);
            trackStatus.preview.name = "Audio Take 1";
        } else {
            const auto preview = std::find_if(
                previews.begin(), previews.end(),
                [&item](const auto& candidate) { return candidate.trackId == item.track.id; });

            if (preview != previews.end()) {
                trackStatus.preview = preview->clip;
                trackStatus.noteCount = preview->noteCount;
                trackStatus.sustainCount = preview->sustainCount;
                trackStatus.overflow = preview->overflow;
                trackStatus.droppedEvents = preview->droppedEvents;
                trackStatus.clipStartTick = preview->clip.startTick;
                trackStatus.clipLengthTicks = preview->clip.lengthTicks;
                trackStatus.liveLengthTicks =
                    status.loopEnabled ? preview->clip.lengthTicks
                                       : std::max<std::int64_t>(
                                             0, snapshot.positionTicks - preview->clip.startTick);
            } else {
                trackStatus.clipStartTick = 0;
                trackStatus.clipLengthTicks = 1;
                trackStatus.liveLengthTicks = 0;
            }
        }

        status.overflow = status.overflow || trackStatus.overflow;
        status.glitch = status.glitch || trackStatus.audioGlitch;
        status.droppedAudioFrames += trackStatus.audioDroppedFrames;
        status.tracks.push_back(std::move(trackStatus));
    }

    return status;
}

}  // namespace ihub
