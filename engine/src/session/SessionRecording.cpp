#include "Session.h"

#include "arrangement/ArrangementTypes.h"

#include <algorithm>
#include <cmath>
#include <cstdint>
#include <string>
#include <utility>

namespace ihub {

namespace {

std::uint64_t slotBit(int slot) noexcept {
    if (slot < 0 || slot >= recording::maximumCaptureSlots) return 0;

    return std::uint64_t{1} << static_cast<unsigned>(slot);
}

std::string makeRecordedClipId() {
    return "clip-" + juce::Uuid().toString().toStdString();
}

}  // namespace

void Session::resetRecordingState() noexcept {
    recordingCaptureActive.store(false, std::memory_order_release);
    recordingCaptureMask.store(0, std::memory_order_release);
    recordingActiveFlag.store(false, std::memory_order_release);
    recordingFinalizing.store(false, std::memory_order_release);
    recordingCaptureLatencySamples.store(0, std::memory_order_relaxed);
    recordingHasLastCaptureTick.store(false, std::memory_order_relaxed);
    recordingLastCaptureEndTick.store(0, std::memory_order_relaxed);

    const std::lock_guard<std::mutex> lock(recordingMutex);
    recordingRecorder.reset();
    recordingError.clear();
    recordingLatency = {};
    recordingSetup = {};
    recordingTracks.clear();
    recordingArmedTrackIds.clear();
    recordingFinalizedClips.clear();
    recordingFinalizedRevision = 0;
    recordingLastDigest.clear();
    recordingCapture.resetAll();
}

recording::LatencyCompensation Session::makeLatencyCompensation(double configuredMs) const {
    recording::LatencyCompensation result;
    const auto boundedMs = std::clamp(configuredMs, 0.0, recording::maxConfiguredLatencyMs);
    const auto rate = sampleRate > 0.0 ? sampleRate : 48000.0;
    int automatic = engine != nullptr ? std::max(0, engine->getLatencySamples()) : 0;

    if (devices.isOpen())
        automatic += std::max(0, devices.getManager().getOutputLatencyInSamples());

    result.automaticSamples = automatic;
    result.configuredMs = boundedMs;
    result.configuredSamples = static_cast<int>(std::llround(boundedMs * rate / 1000.0));
    result.totalSamples = result.automaticSamples + result.configuredSamples;
    result.totalMs = static_cast<double>(result.totalSamples) * 1000.0 / rate;
    return result;
}

void Session::drainRecordingCaptureLocked() {
    for (const auto& track : recordingTracks) {
        if (track.slot < 0) continue;

        recording::CaptureEvent event;

        while (recordingCapture.pop(track.slot, event))
            recordingRecorder.consume(track.slot, event);

        recordingRecorder.setDroppedEvents(track.slot, recordingCapture.droppedCount(track.slot));
    }
}

bool Session::startRecording(std::string& error, int& status) {
    error.clear();
    status = 400;
    const std::lock_guard<std::mutex> operationLock(recordingOperationMutex);

    if (!prepared || engine == nullptr || arrangementMix == nullptr) {
        error = "no audio session is attached";
        status = 503;
        return false;
    }

    {
        const std::lock_guard<std::mutex> lock(recordingMutex);

        if (recordingActiveFlag.load(std::memory_order_acquire) ||
            recordingFinalizing.load(std::memory_order_acquire)) {
            error = "recording is already in progress";
            status = 409;
            return false;
        }
    }

    const auto arrangementStatus = getArrangementStatus();

    if (!arrangementStatus.active) {
        error = "arrangement is not active; activate arrangement before recording";
        status = 409;
    } else if (!arrangementStatus.ready) {
        error = arrangementStatus.playbackError.empty()
                    ? "arrangement is not ready"
                    : "arrangement is not ready: " + arrangementStatus.playbackError;
        status = 409;
    }

    if (!error.empty()) {
        const std::lock_guard<std::mutex> lock(recordingMutex);
        recordingError = error;
        recordingLastDigest.clear();
        return false;
    }

    const auto domain = arrangementModel.snapshot();
    const auto entries = arrangementTrackEntries();
    std::vector<recording::RecorderTrack> tracks;
    std::vector<std::string> armedIds;

    for (const auto& track : domain.data.tracks) {
        if (!track.armed) continue;

        armedIds.push_back(track.id);

        if (track.recordMode == arrangement::RecordMode::audio) {
            error = "track " + track.id +
                    " is armed for audio recording; audio recording is not implemented yet";
            status = 400;
            break;
        }

        const auto entry =
            std::find_if(entries.begin(), entries.end(),
                         [&track](const ArrangementTrackEntry& candidate) {
                             return candidate.id == track.id;
                         });

        if (entry == entries.end() || entry->slot < 0) continue;

        recording::RecorderTrack setup;
        setup.trackId = track.id;
        setup.slot = entry->slot;
        setup.overdub = track.overdub;
        tracks.push_back(std::move(setup));
    }

    if (error.empty() && tracks.empty()) {
        error = "no MIDI tracks are armed for recording";
        status = 409;
    }

    if (!error.empty()) {
        const std::lock_guard<std::mutex> lock(recordingMutex);
        recordingError = error;
        recordingLastDigest.clear();
        return false;
    }

    auto& transport = getTransport();

    if (transport.isCountingIn()) {
        error = "the transport count-in is already running";
        status = 409;
        const std::lock_guard<std::mutex> lock(recordingMutex);
        recordingError = error;
        recordingLastDigest.clear();
        return false;
    }

    const auto loop = transport.getLoop();
    const bool loopEnabled = loop.enabled && loop.endTick > loop.startTick;

    if (!transport.isPlaying()) {
        transport.setPlaying(true);
        updateFxTransport();
    }

    const auto snapshot = transport.snapshot();
    const auto startTick = std::max<std::int64_t>(0, snapshot.positionTicks);

    recording::RecorderSetup setup;
    setup.startTick = startTick;
    setup.loopEnabled = loopEnabled;
    setup.loopStartTick = loopEnabled ? loop.startTick : 0;
    setup.loopEndTick = loopEnabled ? loop.endTick : 0;

    const auto latency = makeLatencyCompensation(domain.data.settings.recordingLatencyCompensationMs);

    {
        const std::lock_guard<std::mutex> lock(recordingMutex);
        recordingCapture.resetAll();
        recordingLatency = latency;
        recordingSetup = setup;
        recordingTracks = tracks;
        recordingArmedTrackIds = armedIds;
        recordingRecorder.begin(setup, tracks);
        recordingFinalizedClips.clear();
        recordingFinalizedRevision = 0;
        recordingError.clear();
        recordingFinalizing.store(false, std::memory_order_release);
        recordingLastDigest.clear();
        recordingHasLastCaptureTick.store(false, std::memory_order_relaxed);
        recordingLastCaptureEndTick.store(0, std::memory_order_relaxed);

        std::uint64_t mask = 0;

        for (const auto& track : tracks) mask |= slotBit(track.slot);

        recordingCaptureLatencySamples.store(latency.totalSamples, std::memory_order_relaxed);
        recordingCaptureMask.store(mask, std::memory_order_release);
        recordingActiveFlag.store(true, std::memory_order_release);
        recordingCaptureActive.store(true, std::memory_order_release);
    }

    status = 200;
    error.clear();
    return true;
}

bool Session::stopRecording(bool stopTransport, std::string& error, int& status) {
    error.clear();
    status = 400;
    const std::lock_guard<std::mutex> operationLock(recordingOperationMutex);

    std::vector<arrangement::MidiClip> clipsToAdd;

    {
        const std::lock_guard<std::mutex> lock(recordingMutex);

        if (recordingFinalizing.load(std::memory_order_acquire)) {
            error = "recording is already finalizing";
            status = 409;
            return false;
        }

        if (!recordingActiveFlag.load(std::memory_order_acquire)) {
            error = "no recording is in progress";
            status = 409;
            return false;
        }

        recordingCaptureMask.store(0, std::memory_order_release);
        recordingCaptureActive.store(false, std::memory_order_release);

        auto& transport = getTransport();
        const auto snapshot = transport.snapshot();

        if (stopTransport) {
            transport.setPlaying(false);
            updateFxTransport();
        }

        drainRecordingCaptureLocked();
        recordingRecorder.finish(snapshot.positionTicks);
        clipsToAdd = recordingRecorder.finalClips();

        for (auto& clip : clipsToAdd) clip.id = makeRecordedClipId();

        recordingFinalizing.store(true, std::memory_order_release);
        recordingLastDigest.clear();
    }

    bool applied = true;
    std::string applyError;
    int applyStatus = 400;
    arrangement::ArrangementSnapshot appliedSnapshot;

    if (!clipsToAdd.empty()) {
        applied = false;

        for (int attempt = 0; attempt < 8; ++attempt) {
            const auto snapshot = arrangementModel.snapshot();

            if (arrangementModel.apply(
                    static_cast<std::int64_t>(snapshot.revision),
                    [&clipsToAdd](arrangement::ArrangementData& next, std::string& mutationError,
                                  int& mutationStatus) {
                        if (static_cast<int>(next.clips.size() + clipsToAdd.size()) >
                            arrangement::maxClips) {
                            mutationStatus = 400;
                            mutationError = "arrangement can hold at most " +
                                            std::to_string(arrangement::maxClips) + " clips";
                            return false;
                        }

                        for (const auto& clip : clipsToAdd) next.clips.push_back(clip);

                        return true;
                    },
                    appliedSnapshot, applyError, applyStatus)) {
                applied = true;
                break;
            }

            if (applyStatus != 409) break;
            applyError.clear();
            applyStatus = 400;
        }
    } else {
        appliedSnapshot = arrangementModel.snapshot();
    }

    if (applied) refreshArrangementPlayback();

    {
        const std::lock_guard<std::mutex> lock(recordingMutex);
        recordingFinalizing.store(false, std::memory_order_release);
        recordingActiveFlag.store(false, std::memory_order_release);

        if (applied) {
            recordingFinalizedClips = clipsToAdd;
            recordingFinalizedRevision = appliedSnapshot.revision;
            recordingError.clear();
        } else {
            recordingFinalizedClips.clear();
            recordingFinalizedRevision = 0;
            recordingError =
                applyError.empty() ? "failed to finalize the recording" : applyError;
            error = recordingError;
            status = applyStatus >= 400 ? applyStatus : 400;
        }

        recordingLastDigest.clear();
    }

    if (!applied) return false;

    status = 200;
    error.clear();
    return true;
}

bool Session::isRecordingActive() const noexcept {
    return recordingActiveFlag.load(std::memory_order_acquire) ||
           recordingFinalizing.load(std::memory_order_acquire);
}

void Session::clearRecordingError() {
    const std::lock_guard<std::mutex> lock(recordingMutex);

    if (recordingActiveFlag.load(std::memory_order_acquire) ||
        recordingFinalizing.load(std::memory_order_acquire))
        return;

    recordingError.clear();
    recordingLastDigest.clear();
}

bool Session::pollRecording() {
    const std::lock_guard<std::mutex> lock(recordingMutex);
    const bool active = recordingActiveFlag.load(std::memory_order_acquire);
    const bool finalizing = recordingFinalizing.load(std::memory_order_acquire);

    if (!active && !finalizing) return false;

    if (active) drainRecordingCaptureLocked();

    const auto snapshot = getTransport().snapshot();
    const auto digest = recording::Status{}.state + "|" + std::to_string(active) + "|" +
                        std::to_string(finalizing) + "|" +
                        std::to_string(snapshot.countingIn) + "|" +
                        std::to_string(snapshot.countInBeatsRemaining) + "|" +
                        std::to_string(snapshot.countInBarsRemaining) + "|" +
                        std::to_string(snapshot.positionTicks) + "|" + recordingError + "|" +
                        std::to_string(recordingFinalizedRevision);

    if (digest == recordingLastDigest) return false;

    recordingLastDigest = digest;
    return true;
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
        const auto entry =
            std::find_if(entries.begin(), entries.end(),
                         [&track](const ArrangementTrackEntry& candidate) {
                             return candidate.id == track.id;
                         });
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
    status.currentTick = snapshot.positionTicks;
    status.countInBarsRemaining = snapshot.countInBarsRemaining;
    status.countInBeatsRemaining = snapshot.countInBeatsRemaining;
    status.loopEnabled = (active || finalizing) ? recordingSetup.loopEnabled : snapshot.loop.enabled;
    status.loopStartTick =
        (active || finalizing) ? recordingSetup.loopStartTick : snapshot.loop.startTick;
    status.loopEndTick =
        (active || finalizing) ? recordingSetup.loopEndTick : snapshot.loop.endTick;
    status.latency = (active || finalizing)
                         ? recordingLatency
                         : makeLatencyCompensation(
                               domain.data.settings.recordingLatencyCompensationMs);
    status.armedTrackIds = (active || finalizing) ? recordingArmedTrackIds : armedIds;
    status.finalizedClips = recordingFinalizedClips;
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
            status.lengthTicks = std::max<std::int64_t>(0, snapshot.positionTicks - status.startTick);
        }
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

        const auto preview =
            std::find_if(previews.begin(), previews.end(), [&item](const auto& candidate) {
                return candidate.trackId == item.track.id;
            });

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

        status.overflow = status.overflow || trackStatus.overflow;
        status.tracks.push_back(std::move(trackStatus));
    }

    return status;
}

}  // namespace ihub
