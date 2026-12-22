#include "Session.h"

#include "arrangement/ArrangementTypes.h"
#include "recording/MediaPaths.h"
#include "recording/SpoolPaths.h"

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

std::string makeRecordedClipId() { return "clip-" + juce::Uuid().toString().toStdString(); }

std::string makeRecordedAssetId() { return "asset-" + juce::Uuid().toString().toStdString(); }

struct PendingAudioTrack {
    bool midiFallback = false;
    std::string trackId;
    int slot = -1;
    bool overdub = true;
};

}  // namespace

void Session::resetRecordingState() noexcept {
    recordingCaptureActive.store(false, std::memory_order_release);
    recordingCaptureMask.store(0, std::memory_order_release);
    recordingAudioCaptureActive.store(false, std::memory_order_release);
    recordingAudioCaptureMask.store(0, std::memory_order_release);
    recordingActiveFlag.store(false, std::memory_order_release);
    recordingFinalizing.store(false, std::memory_order_release);
    recordingCaptureLatencySamples.store(0, std::memory_order_relaxed);
    recordingHasLastCaptureTick.store(false, std::memory_order_relaxed);
    recordingLastCaptureEndTick.store(0, std::memory_order_relaxed);

    std::vector<std::unique_ptr<recording::AudioTakeWriter>> writers;
    std::vector<int> mutedSlots;

    {
        const std::lock_guard<std::mutex> lock(recordingMutex);

        for (auto& writer : audioWriters) {
            if (writer == nullptr) continue;
            mutedSlots.push_back(writer->getSetup().slot);
            writer->requestAbort();
            writers.push_back(std::move(writer));
        }

        audioWriters.clear();
        recordingRecorder.reset();
        recordingError.clear();
        recordingLatency = {};
        recordingSetup = {};
        recordingTracks.clear();
        recordingArmedTrackIds.clear();
        recordingFinalizedClips.clear();
        recordingFinalizedAssets.clear();
        recordingFinalizedRevision = 0;
        recordingLastDigest.clear();
        recordingCapture.resetAll();
    }

    if (engine != nullptr && isStreamActive()) waitForAudioCaptureQuiesce();

    for (auto& writer : writers) {
        if (writer == nullptr) continue;
        writer->join();
    }

    for (const int slot : mutedSlots) {
        audioCaptureBank.releaseSlot(slot);

        if (engine != nullptr && slot >= 0 && slot < engine->getNumSlots())
            engine->getSlot(slot).setClipPlaybackMuted(false);
    }

    audioCaptureBank.releaseAll();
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
    std::vector<recording::RecorderTrack> midiTracks;
    std::vector<PendingAudioTrack> audioTracks;
    std::vector<std::string> armedIds;

    for (const auto& track : domain.data.tracks) {
        if (!track.armed) continue;

        armedIds.push_back(track.id);
        const auto entry = std::find_if(
            entries.begin(), entries.end(),
            [&track](const ArrangementTrackEntry& candidate) { return candidate.id == track.id; });

        if (track.recordMode == arrangement::RecordMode::audio) {
            if (entry == entries.end() || entry->slot < 0 || entry->slot >= engine->getNumSlots()) {
                error = "track " + track.id + " is armed for audio recording but has no audio slot";
                status = 409;
                break;
            }

            if (!arrangementSlotHasSource(entry->slot)) {
                error =
                    "track " + track.id + " is armed for audio recording but has no audio source";
                status = 409;
                break;
            }

            PendingAudioTrack pending;
            pending.trackId = track.id;
            pending.slot = entry->slot;
            pending.overdub = track.overdub;
            audioTracks.push_back(std::move(pending));
            continue;
        }

        if (entry == entries.end() || entry->slot < 0) continue;

        recording::RecorderTrack setup;
        setup.trackId = track.id;
        setup.slot = entry->slot;
        setup.overdub = track.overdub;
        midiTracks.push_back(std::move(setup));

        if (arrangementSlotHasSource(entry->slot)) {
            PendingAudioTrack pending;
            pending.midiFallback = true;
            pending.trackId = track.id;
            pending.slot = entry->slot;
            pending.overdub = track.overdub;
            audioTracks.push_back(std::move(pending));
        }
    }

    if (error.empty() && midiTracks.empty() && audioTracks.empty()) {
        error = "no tracks are armed for recording";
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
    const double bpm =
        std::clamp(snapshot.bpm, arrangement::minRecordedBpm, arrangement::maxRecordedBpm);

    recording::RecorderSetup setup;
    setup.startTick = startTick;
    setup.loopEnabled = loopEnabled;
    setup.loopStartTick = loopEnabled ? loop.startTick : 0;
    setup.loopEndTick = loopEnabled ? loop.endTick : 0;

    const auto latency =
        makeLatencyCompensation(domain.data.settings.recordingLatencyCompensationMs);
    const int captureChannels = std::clamp(numChannels, 1, 2);
    const double captureSampleRate = sampleRate > 0.0 ? sampleRate : 48000.0;

    std::vector<recording::AudioTakeSetup> audioSetups;
    audioSetups.reserve(audioTracks.size());

    if (!audioTracks.empty()) {
        const std::lock_guard<std::mutex> spoolLock(spoolMutex);

        if (spoolDirectoryPath.empty()) loadSpoolLocked();

        const juce::File directory{juce::String(spoolDirectoryPath)};

        if (!directory.exists() && !directory.createDirectory()) {
            error = "could not create recording spool directory: " +
                    directory.getFullPathName().toStdString();
            status = 409;
        }

        if (error.empty()) {
            if (spoolJournal.projectPath.empty()) spoolJournal.projectPath = projectPath;

            const auto now = juce::Time::currentTimeMillis();

            for (const auto& pending : audioTracks) {
                recording::AudioTakeSetup take;
                take.assetId = makeRecordedAssetId();
                take.clipId = makeRecordedClipId();
                take.trackId = pending.trackId;
                take.slot = pending.slot;
                take.projectPath = projectPath;
                take.wavPath = directory.getChildFile("take-" + juce::String(take.assetId) + ".wav")
                                   .getFullPathName()
                                   .toStdString();
                take.peaksPath =
                    directory.getChildFile("take-" + juce::String(take.assetId) + ".peaks.json")
                        .getFullPathName()
                        .toStdString();
                take.sampleRate = captureSampleRate;
                take.bpm = bpm;
                take.channels = captureChannels;
                take.clipStartTick = startTick;
                take.loopEnabled = loopEnabled;
                take.loopStartTick = setup.loopStartTick;
                take.loopEndTick = setup.loopEndTick;
                take.latencyTrimSamples = std::max(0, latency.totalSamples);
                take.peakBucketFrames = recording::defaultPeakBucketFrames;
                take.midiFallback = pending.midiFallback;

                recording::SpoolTake entry;
                entry.takeId = take.assetId;
                entry.assetId = take.assetId;
                entry.clipId = take.clipId;
                entry.status = "recording";
                entry.projectPath = take.projectPath;
                entry.trackId = take.trackId;
                entry.slot = take.slot;
                entry.wavPath = take.wavPath;
                entry.peaksPath = take.peaksPath;
                entry.startTick = take.clipStartTick;
                entry.recordedSampleRate = take.sampleRate;
                entry.recordedBpm = take.bpm;
                entry.channels = take.channels;
                entry.peakBucketFrames = take.peakBucketFrames;
                entry.trimSamples = take.latencyTrimSamples;
                entry.name = "Audio Take 1";
                entry.colour = arrangement::defaultClipColour;
                entry.gainDb = 0.0;
                entry.startedAtMs = now;
                entry.updatedAtMs = now;
                recording::upsertSpoolTake(spoolJournal, entry);
                audioSetups.push_back(std::move(take));
            }

            std::string journalError;

            if (!recording::saveSpoolJournal(directory, spoolJournal, journalError)) {
                error = journalError;
                status = 409;
            } else {
                spoolJournalExists = true;
            }
        }
    }

    std::vector<std::unique_ptr<recording::AudioTakeWriter>> newWriters;

    if (error.empty() && !audioSetups.empty()) {
        for (const auto& take : audioSetups) {
            if (!audioCaptureBank.prepareSlot(take.slot, take.channels,
                                              recording::audioCaptureRingFrames)) {
                error = "could not allocate the audio capture buffer for track " + take.trackId;
                status = 409;
                break;
            }

            auto writer = std::make_unique<recording::AudioTakeWriter>(
                take, audioCaptureBank.ring(take.slot));
            std::string startError;

            if (!writer->start(startError)) {
                error = startError;
                status = 409;
                break;
            }

            newWriters.push_back(std::move(writer));
        }
    }

    if (!error.empty()) {
        for (auto& writer : newWriters) {
            writer->requestAbort();
            writer->join();
        }

        for (const auto& take : audioSetups) audioCaptureBank.releaseSlot(take.slot);

        if (!audioSetups.empty()) {
            const std::lock_guard<std::mutex> spoolLock(spoolMutex);
            const auto now = juce::Time::currentTimeMillis();

            for (const auto& take : audioSetups) {
                if (auto* entry = recording::findSpoolTake(spoolJournal, take.assetId);
                    entry != nullptr) {
                    entry->status = "failed";
                    entry->error = error;
                    entry->updatedAtMs = now;
                }
            }

            std::string journalError;

            if (recording::saveSpoolJournal(juce::File(juce::String(spoolDirectoryPath)),
                                            spoolJournal, journalError))
                spoolJournalExists = true;
            else
                spoolError = journalError;
        }

        const std::lock_guard<std::mutex> lock(recordingMutex);
        recordingError = error;
        recordingLastDigest.clear();
        return false;
    }

    for (const auto& take : audioSetups) {
        if (!take.midiFallback && take.slot >= 0 && take.slot < engine->getNumSlots())
            engine->getSlot(take.slot).setClipPlaybackMuted(true);
    }

    {
        const std::lock_guard<std::mutex> lock(recordingMutex);
        recordingCapture.resetAll();
        recordingLatency = latency;
        recordingSetup = setup;
        recordingTracks = midiTracks;
        recordingArmedTrackIds = armedIds;
        recordingRecorder.begin(setup, midiTracks);
        recordingFinalizedClips.clear();
        recordingFinalizedAssets.clear();
        recordingFinalizedRevision = 0;
        recordingError.clear();
        recordingFinalizing.store(false, std::memory_order_release);
        recordingLastDigest.clear();
        recordingHasLastCaptureTick.store(false, std::memory_order_relaxed);
        recordingLastCaptureEndTick.store(0, std::memory_order_relaxed);
        audioWriters = std::move(newWriters);

        std::uint64_t midiMask = 0;

        for (const auto& track : midiTracks) midiMask |= slotBit(track.slot);

        std::uint64_t audioMask = 0;

        for (const auto& take : audioSetups) audioMask |= slotBit(take.slot);

        recordingCaptureLatencySamples.store(latency.totalSamples, std::memory_order_relaxed);
        recordingCaptureMask.store(midiMask, std::memory_order_release);
        recordingAudioCaptureMask.store(audioMask, std::memory_order_release);
        recordingActiveFlag.store(true, std::memory_order_release);
        recordingFinalizing.store(false, std::memory_order_release);
        recordingCaptureActive.store(true, std::memory_order_release);
        recordingAudioCaptureActive.store(audioMask != 0, std::memory_order_release);
    }

    status = 200;
    error.clear();
    return true;
}

bool Session::stopRecording(bool stopTransport, std::string& error, int& status) {
    error.clear();
    status = 400;
    const std::lock_guard<std::mutex> operationLock(recordingOperationMutex);

    std::vector<arrangement::Clip> clipsToAdd;
    std::vector<std::unique_ptr<recording::AudioTakeWriter>> writersToJoin;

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
        recordingAudioCaptureMask.store(0, std::memory_order_release);
        recordingAudioCaptureActive.store(false, std::memory_order_release);
        recordingFinalizing.store(true, std::memory_order_release);

        auto& transport = getTransport();
        const auto snapshot = transport.snapshot();

        if (stopTransport) {
            transport.setPlaying(false);
            updateFxTransport();
        }

        drainRecordingCaptureLocked();
        recordingRecorder.finish(snapshot.positionTicks);

        for (auto& clip : recordingRecorder.finalClips()) {
            clip.id = makeRecordedClipId();
            clipsToAdd.emplace_back(std::move(clip));
        }

        for (auto& writer : audioWriters) {
            if (writer != nullptr) writersToJoin.push_back(std::move(writer));
        }

        audioWriters.clear();
        recordingLastDigest.clear();
    }

    if (!writersToJoin.empty()) waitForAudioCaptureQuiesce();

    for (auto& writer : writersToJoin) {
        writer->requestStop();
        writer->join();
    }

    std::vector<arrangement::Clip> audioClipsToAdd;
    std::vector<recording::AudioAsset> finalizedAssets;
    std::string audioError;

    for (const auto& writer : writersToJoin) {
        const auto& setup = writer->getSetup();
        const auto& result = writer->getResult();

        if (!result.success) {
            if (!result.error.empty()) audioError = result.error;
            continue;
        }

        if (result.emptyTake || result.lengthSamples <= 0) continue;

        if (result.setup.midiFallback) {
            bool midiHasContent = false;

            for (const auto& existing : clipsToAdd) {
                const auto* midi = std::get_if<arrangement::MidiClip>(&existing);

                if (midi == nullptr || midi->trackId != result.setup.trackId) continue;

                if (!midi->notes.empty() || !midi->sustain.empty()) midiHasContent = true;
            }

            if (midiHasContent || result.peakLevel < 1.0e-5f) continue;

            clipsToAdd.erase(
                std::remove_if(clipsToAdd.begin(), clipsToAdd.end(),
                               [&result](const arrangement::Clip& existing) {
                                   const auto* midi =
                                       std::get_if<arrangement::MidiClip>(&existing);
                                   return midi != nullptr &&
                                          midi->trackId == result.setup.trackId;
                               }),
                clipsToAdd.end());
        }

        arrangement::AudioClip clip;
        clip.id = setup.clipId;
        clip.trackId = setup.trackId;
        clip.startTick = std::max<std::int64_t>(0, result.startTick);
        clip.lengthTicks = std::max<std::int64_t>(1, result.lengthTicks);
        clip.assetId = setup.assetId;
        clip.sourceOffsetSamples = 0;
        clip.lengthSamples = std::max<std::int64_t>(1, result.lengthSamples);
        clip.recordedSampleRate = setup.sampleRate;
        clip.recordedBpm = setup.bpm;
        clip.gainDb = 0.0;
        clip.fadeInTicks = 0;
        clip.fadeOutTicks = 0;
        clip.name = "Audio Take 1";
        clip.colour = arrangement::defaultClipColour;
        clip.muted = false;

        recording::AudioAsset asset;
        asset.summary.id = setup.assetId;
        asset.summary.trackId = setup.trackId;
        asset.summary.clipId = setup.clipId;
        asset.summary.projectPath = setup.projectPath;
        asset.summary.wavPath = setup.wavPath;
        asset.summary.peaksPath = setup.peaksPath;
        asset.summary.format = "wav-float32";
        asset.summary.recordedSampleRate = setup.sampleRate;
        asset.summary.recordedBpm = setup.bpm;
        asset.summary.channels = setup.channels;
        asset.summary.lengthSamples = clip.lengthSamples;
        asset.summary.peakBucketFrames = setup.peakBucketFrames;
        asset.summary.status = "finalized";
        asset.summary.createdAtMs = juce::Time::currentTimeMillis();
        asset.peaks = result.peaks;
        asset.summary.peakCount = static_cast<int>(asset.peaks.size());

        audioClipsToAdd.emplace_back(std::move(clip));
        finalizedAssets.push_back(std::move(asset));
    }

    if (!audioError.empty()) {
        updateSpoolAfterStop(writersToJoin, audioError, false);
        releaseAudioTakeResources(writersToJoin);

        const std::lock_guard<std::mutex> lock(recordingMutex);
        recordingFinalizing.store(false, std::memory_order_release);
        recordingActiveFlag.store(false, std::memory_order_release);
        recordingFinalizedClips.clear();
        recordingFinalizedAssets.clear();
        recordingFinalizedRevision = 0;
        recordingError = "audio recording finalize failed: " + audioError;
        recordingLastDigest.clear();
        error = recordingError;
        status = 400;
        return false;
    }

    for (auto& clip : audioClipsToAdd) clipsToAdd.push_back(std::move(clip));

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

    updateSpoolAfterStop(writersToJoin, applied ? std::string{} : applyError, applied);
    releaseAudioTakeResources(writersToJoin);

    {
        const std::lock_guard<std::mutex> lock(recordingMutex);
        recordingFinalizing.store(false, std::memory_order_release);
        recordingActiveFlag.store(false, std::memory_order_release);

        if (applied) {
            recordingFinalizedClips = clipsToAdd;
            recordingFinalizedAssets.clear();
            recordingFinalizedAssets.reserve(finalizedAssets.size());

            for (auto& asset : finalizedAssets) {
                asset.summary.mediaEntry = recording::mediaEntryForAsset(asset.summary.id);
                asset.summary.decodeStatus = "loading";
                recordingFinalizedAssets.push_back(asset.toSummary());
                audioAssets.add(asset);
            }

            recordingFinalizedRevision = appliedSnapshot.revision;
            recordingError.clear();
        } else {
            recordingFinalizedClips.clear();
            recordingFinalizedAssets.clear();
            recordingFinalizedRevision = 0;
            recordingError = applyError.empty() ? "failed to finalize the recording" : applyError;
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
    std::string audioDigest;

    for (const auto& writer : audioWriters) {
        if (writer == nullptr) continue;

        audioDigest += "|" + std::to_string(writer->capturedFrames()) + ":" +
                       std::to_string(writer->writtenFrames()) + ":" +
                       std::to_string(writer->droppedFrames()) + ":" +
                       std::to_string(writer->currentStartTick());
    }

    const auto digest = recording::Status{}.state + "|" + std::to_string(active) + "|" +
                        std::to_string(finalizing) + "|" + std::to_string(snapshot.countingIn) +
                        "|" + std::to_string(snapshot.countInBeatsRemaining) + "|" +
                        std::to_string(snapshot.countInBarsRemaining) + "|" +
                        std::to_string(snapshot.positionTicks) + "|" + recordingError + "|" +
                        std::to_string(recordingFinalizedRevision) + audioDigest;

    if (digest == recordingLastDigest) return false;

    recordingLastDigest = digest;
    return true;
}

}  // namespace ihub
