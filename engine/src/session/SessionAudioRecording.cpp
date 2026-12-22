#include "Session.h"

#include "recording/SpoolPaths.h"
#include "recording/WavFloatFile.h"

#include <algorithm>
#include <chrono>
#include <cmath>
#include <cstdint>
#include <limits>
#include <thread>

namespace ihub {

namespace {

std::int64_t ticksForSamples(std::int64_t samples, double sampleRate, double bpm) {
    if (samples <= 0 || sampleRate <= 0.0 || bpm <= 0.0) return 1;

    const double ticks = static_cast<double>(samples) / sampleRate * (bpm / 60.0) * 960.0;

    if (!std::isfinite(ticks) || ticks < 1.0) return 1;

    return static_cast<std::int64_t>(std::llround(ticks));
}

}  // namespace

void Session::captureAudioForRecording(int slot, const AudioEngine::Slot& slotObject,
                                       int numSamples) noexcept {
    if (numSamples <= 0 || !audioCaptureBank.isPrepared(slot)) return;

    const auto& tap = slotObject.getCaptureTapBuffer();
    const auto& timeline = getTransport().getBlockTimeline();

    if (!timeline.playing || timeline.segmentCount <= 0 || !(timeline.ticksPerSample > 0.0)) return;

    const auto* const* source = tap.getArrayOfReadPointers();
    const int channels = tap.getNumChannels();

    for (int segmentIndex = 0; segmentIndex < timeline.segmentCount; ++segmentIndex) {
        const auto& segment = timeline.segments[segmentIndex];
        const int start = std::max(0, segment.startSample);
        const int end = std::min(numSamples, segment.endSample);

        if (end <= start) continue;

        const double tick = segment.startTick + static_cast<double>(start - segment.startSample) *
                                                    timeline.ticksPerSample;

        if (!std::isfinite(tick)) continue;

        const double anchorValue = tick / timeline.ticksPerSample;

        if (!std::isfinite(anchorValue) || anchorValue < 0.0 ||
            anchorValue > static_cast<double>(std::numeric_limits<std::int64_t>::max() / 2))
            continue;

        const auto anchor = static_cast<std::int64_t>(std::llround(anchorValue));
        audioCaptureBank.write(slot, source, channels, end - start, start, anchor);
    }
}

void Session::waitForAudioCaptureQuiesce() noexcept {
    if (!isStreamActive()) {
        std::this_thread::sleep_for(std::chrono::milliseconds(5));
        return;
    }

    const auto startEpoch = renderBlockEpoch.load(std::memory_order_acquire);
    const auto deadline = std::chrono::steady_clock::now() + std::chrono::milliseconds(150);

    while (std::chrono::steady_clock::now() < deadline) {
        if (renderBlockEpoch.load(std::memory_order_acquire) >= startEpoch + 2) return;

        std::this_thread::sleep_for(std::chrono::milliseconds(1));
    }
}

std::vector<std::string> Session::activeAudioTakeIdsLocked() const {
    std::vector<std::string> ids;
    ids.reserve(audioWriters.size());

    for (const auto& writer : audioWriters)
        if (writer != nullptr) ids.push_back(writer->getSetup().assetId);

    return ids;
}

void Session::loadSpoolLocked() {
    spoolDirectoryPath =
        recording::spoolDirectoryForProjectPath(projectPath).getFullPathName().toStdString();
    spoolError.clear();

    recording::SpoolJournal loaded;
    bool exists = false;
    std::string error;

    if (!recording::loadSpoolJournal(juce::File(juce::String(spoolDirectoryPath)), loaded, exists,
                                     error)) {
        spoolError = error;
        loaded = {};
        exists = false;
    }

    loaded.projectPath = projectPath;
    spoolJournal = std::move(loaded);
    spoolJournalExists = exists;
}

void Session::markInterruptedTakesLocked(const std::vector<std::string>& activeTakeIds,
                                         bool persist) {
    bool changed = false;

    for (auto& take : spoolJournal.takes) {
        if (take.status != "recording") continue;

        const bool active = std::find(activeTakeIds.begin(), activeTakeIds.end(), take.takeId) !=
                            activeTakeIds.end();

        if (active) continue;

        take.status = "interrupted";

        if (take.error.empty()) take.error = "recording was interrupted before finalize";

        const auto info = recording::inspectWavFile(take.wavPath);

        if (info.valid && info.frames > 0) {
            recording::WavFloatInfo repaired;
            (void)recording::repairWavFileHeader(take.wavPath, &repaired);
            const auto frames = std::max(info.frames, repaired.frames);
            const auto channels = info.channels > 0 ? info.channels : take.channels;

            if (channels >= 1 && channels <= 2) take.channels = channels;

            if (std::isfinite(info.sampleRate) &&
                info.sampleRate >= arrangement::minRecordedSampleRate &&
                info.sampleRate <= arrangement::maxRecordedSampleRate)
                take.recordedSampleRate = info.sampleRate;

            const auto trim = std::max<std::int64_t>(0, take.trimSamples);
            take.framesCaptured = std::max(take.framesCaptured, frames + trim);
            take.lengthSamples = std::max(take.lengthSamples, frames);
            take.lengthTicks = std::max(
                take.lengthTicks,
                ticksForSamples(take.lengthSamples, take.recordedSampleRate, take.recordedBpm));
        }

        take.updatedAtMs = juce::Time::currentTimeMillis();
        changed = true;
    }

    if (changed && persist && spoolJournalExists) {
        std::string error;

        if (!recording::saveSpoolJournal(juce::File(juce::String(spoolDirectoryPath)), spoolJournal,
                                         error))
            spoolError = error;

        spoolJournalExists = true;
    }
}

void Session::setProjectPath(const std::string& path) {
    std::vector<std::string> activeIds;

    {
        const std::lock_guard<std::mutex> lock(recordingMutex);
        activeIds = activeAudioTakeIdsLocked();
    }

    const std::lock_guard<std::mutex> spoolLock(spoolMutex);
    projectPath = path;
    loadSpoolLocked();
    markInterruptedTakesLocked(activeIds, true);
}

recording::SpoolState Session::getSpoolState() const {
    std::vector<std::string> activeIds;

    {
        const std::lock_guard<std::mutex> lock(recordingMutex);
        activeIds = activeAudioTakeIdsLocked();
    }

    const std::lock_guard<std::mutex> spoolLock(spoolMutex);
    return recording::buildSpoolState(juce::File(juce::String(spoolDirectoryPath)), projectPath,
                                      spoolJournal, spoolJournalExists, activeIds);
}

recording::SpoolState Session::reloadSpoolState() {
    std::vector<std::string> activeIds;

    {
        const std::lock_guard<std::mutex> lock(recordingMutex);
        activeIds = activeAudioTakeIdsLocked();
    }

    const std::lock_guard<std::mutex> spoolLock(spoolMutex);
    loadSpoolLocked();
    markInterruptedTakesLocked(activeIds, true);
    return recording::buildSpoolState(juce::File(juce::String(spoolDirectoryPath)), projectPath,
                                      spoolJournal, spoolJournalExists, activeIds);
}

void Session::updateSpoolAfterStop(
    const std::vector<std::unique_ptr<recording::AudioTakeWriter>>& writers,
    const std::string& finalizeError, bool committed) {
    if (writers.empty()) return;

    const std::lock_guard<std::mutex> spoolLock(spoolMutex);

    if (spoolDirectoryPath.empty()) loadSpoolLocked();

    const auto now = juce::Time::currentTimeMillis();

    for (const auto& writer : writers) {
        if (writer == nullptr) continue;

        const auto& setup = writer->getSetup();
        const auto& result = writer->getResult();
        auto* take = recording::findSpoolTake(spoolJournal, setup.assetId);
        recording::SpoolTake fresh;
        const bool isNew = take == nullptr;

        if (isNew) {
            fresh.takeId = setup.assetId;
            fresh.projectPath = setup.projectPath;
            take = &fresh;
        }

        take->takeId = setup.assetId;
        take->assetId = setup.assetId;
        take->clipId = setup.clipId;
        take->projectPath = setup.projectPath;
        take->trackId = setup.trackId;
        take->slot = setup.slot;
        take->wavPath = setup.wavPath;
        take->peaksPath = setup.peaksPath;
        take->startTick = result.startTick;
        take->recordedSampleRate = setup.sampleRate;
        take->recordedBpm = setup.bpm;
        take->channels = setup.channels;
        take->peakBucketFrames = setup.peakBucketFrames;
        take->trimSamples = setup.latencyTrimSamples;
        take->name = "Audio Take 1";
        take->colour = arrangement::defaultClipColour;
        take->gainDb = 0.0;
        take->fadeInTicks = 0;
        take->fadeOutTicks = 0;
        take->muted = false;
        take->updatedAtMs = now;

        if (take->startedAtMs == 0) take->startedAtMs = now;

        if (result.aborted) {
            take->status = "interrupted";
            take->error = result.error.empty() ? "recording was interrupted" : result.error;
        } else if (!result.success) {
            take->status = "failed";
            take->error = result.error.empty() ? "audio recording finalize failed" : result.error;
        } else if (result.emptyTake || result.lengthSamples <= 0) {
            take->status = "failed";
            take->error = "take was empty (no audio frames captured)";
        } else if (!committed || !finalizeError.empty()) {
            take->status = "failed";
            take->error = finalizeError.empty() ? "recording was not committed to the arrangement"
                                                : finalizeError;
        } else {
            take->status = "finalized";
            take->error.clear();
        }

        take->lengthTicks = result.lengthTicks;
        take->lengthSamples = result.lengthSamples;
        take->framesCaptured = result.framesCaptured;
        take->droppedFrames = result.droppedFrames;
        take->glitch = result.glitch;

        if (isNew) recording::upsertSpoolTake(spoolJournal, fresh);
    }

    const juce::File directory{juce::String(spoolDirectoryPath)};
    std::string journalError;

    if (recording::saveSpoolJournal(directory, spoolJournal, journalError)) {
        spoolJournalExists = true;
    } else {
        spoolError = journalError;
    }
}

void Session::releaseAudioTakeResources(
    const std::vector<std::unique_ptr<recording::AudioTakeWriter>>& writers) noexcept {
    for (const auto& writer : writers) {
        if (writer == nullptr) continue;

        const int slot = writer->getSetup().slot;
        audioCaptureBank.releaseSlot(slot);

        if (engine != nullptr && slot >= 0 && slot < engine->getNumSlots())
            engine->getSlot(slot).setClipPlaybackMuted(false);
    }
}

std::vector<recording::AudioAssetSummary> Session::getAudioAssetSummaries() const {
    return audioAssets.listSummaries();
}

std::vector<recording::AudioAsset> Session::getAudioAssets() const { return audioAssets.listAll(); }

bool Session::getAudioAsset(const std::string& assetId, recording::AudioAsset& out) const {
    return audioAssets.find(assetId, out);
}

}  // namespace ihub
