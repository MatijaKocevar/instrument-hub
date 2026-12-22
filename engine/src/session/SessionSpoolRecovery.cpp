#include "Session.h"

#include "arrangement/ArrangementTypes.h"
#include "arrangement/ArrangementValidation.h"
#include "media/AudioPcmBuffer.h"
#include "recording/AudioAssetLoader.h"
#include "recording/MediaPaths.h"
#include "recording/SpoolJournal.h"
#include "recording/SpoolPaths.h"
#include "recording/WavFloatFile.h"
#include "recording/WaveformPeaks.h"

#include <algorithm>
#include <cmath>
#include <cstdint>
#include <string>
#include <utility>

namespace ihub {

namespace {

std::int64_t ticksForSamples(std::int64_t samples, double sampleRate, double bpm) {
    if (samples <= 0 || sampleRate <= 0.0 || bpm <= 0.0) return 1;

    const double ticks = static_cast<double>(samples) / sampleRate * (bpm / 60.0) * 960.0;

    if (!std::isfinite(ticks) || ticks < 1.0) return 1;

    if (ticks >= static_cast<double>(arrangement::maxTimelineTicks))
        return arrangement::maxTimelineTicks;

    return static_cast<std::int64_t>(std::llround(ticks));
}

std::string makeId(const char* prefix) {
    return std::string(prefix) + juce::Uuid().toString().toStdString();
}

bool copyFileAtomic(const juce::File& source, const juce::File& destination, std::string& error) {
    const auto parent = destination.getParentDirectory();

    if (!parent.exists() && !parent.createDirectory()) {
        error =
            "cannot create the project media directory: " + parent.getFullPathName().toStdString();
        return false;
    }

    const auto temporary = parent.getChildFile(destination.getFileName() + ".tmp");
    temporary.deleteFile();

    if (!source.copyFileTo(temporary)) {
        temporary.deleteFile();
        error = "could not copy the recovered recording to project media: " +
                destination.getFullPathName().toStdString();
        return false;
    }

    if (!temporary.replaceFileIn(destination)) {
        temporary.deleteFile();
        error = "could not store the recovered recording in project media: " +
                destination.getFullPathName().toStdString();
        return false;
    }

    return true;
}

}  // namespace

bool Session::recoverSpoolTake(const std::string& takeId, std::string& error, int& status) {
    error.clear();
    status = 400;
    const std::lock_guard<std::mutex> operationLock(recordingOperationMutex);

    if (isRecordingActive()) {
        error =
            "cannot recover a recording take while recording is in progress; stop recording "
            "first";
        status = 409;
        return false;
    }

    recording::SpoolTake source;
    juce::File spoolDirectory;
    std::string project;

    {
        const std::lock_guard<std::mutex> spoolLock(spoolMutex);

        if (spoolDirectoryPath.empty()) loadSpoolLocked();

        spoolDirectory = juce::File(juce::String(spoolDirectoryPath));
        project = projectPath;
        const auto* take = recording::findSpoolTake(spoolJournal, takeId);

        if (take == nullptr) {
            error = "unknown recording take: " + takeId;
            status = 404;
            return false;
        }

        if (take->status == "finalized") {
            error = "recording take " + takeId + " is already finalized";
            status = 409;
            return false;
        }

        if (take->status == "recording") {
            error = "recording take " + takeId + " is still active";
            status = 409;
            return false;
        }

        if (project.empty()) {
            error = "no project is open";
            status = 409;
            return false;
        }

        if (!recording::spoolTakeMatchesProject(take->projectPath, project)) {
            error = "recording take " + takeId + " belongs to a different project";
            status = 409;
            return false;
        }

        source = *take;
    }

    const auto entries = arrangementTrackEntries();
    const auto track = std::find_if(
        entries.begin(), entries.end(),
        [&source](const ArrangementTrackEntry& entry) { return entry.id == source.trackId; });
    const auto resolvedTrack =
        track != entries.end()
            ? track
            : std::find_if(entries.begin(), entries.end(),
                           [&source](const ArrangementTrackEntry& entry) {
                               return source.slot >= 0 && entry.slot == source.slot;
                           });

    if (resolvedTrack == entries.end()) {
        error = "recording take " + takeId + " references an unknown track";
        status = 400;
        return false;
    }

    const juce::File sourceWav{juce::String(source.wavPath)};

    if (!recording::isDirectChildOf(sourceWav, spoolDirectory) || !sourceWav.existsAsFile()) {
        error = "recording take " + takeId + " has no readable WAV file in the project spool";
        status = 400;
        return false;
    }

    recording::WavFloatInfo info;

    if (!recording::repairWavFileHeader(sourceWav.getFullPathName().toStdString(), &info))
        info = recording::inspectWavFile(sourceWav.getFullPathName().toStdString());

    if (!info.valid || info.frames <= 0) {
        error = "recording take " + takeId + " has no audio frames";
        status = 400;
        return false;
    }

    if (info.channels < 1 || info.channels > 2) {
        error = "recording take " + takeId + " has unsupported channel count " +
                std::to_string(info.channels);
        status = 400;
        return false;
    }

    if (!std::isfinite(info.sampleRate) || info.sampleRate < arrangement::minRecordedSampleRate ||
        info.sampleRate > arrangement::maxRecordedSampleRate) {
        error = "recording take " + takeId + " has an unsupported sample rate";
        status = 400;
        return false;
    }

    const auto maximumFrames =
        static_cast<std::int64_t>(ihub::media::maximumDecodedAssetBytes /
                                  (static_cast<std::uint64_t>(info.channels) * sizeof(float)));

    if (info.frames > maximumFrames) {
        error = "recording take " + takeId + " exceeds the 256 MiB decoded media budget";
        status = 400;
        return false;
    }

    std::string assetId =
        arrangement::isValidAssetId(source.assetId) ? source.assetId : makeId("asset-");
    std::string clipId = arrangement::isSafeId(source.clipId) ? source.clipId : makeId("clip-");

    recording::AudioAsset existingAsset;

    if (audioAssets.find(assetId, existingAsset)) assetId = makeId("asset-");

    const auto initialSnapshot = arrangementModel.snapshot();

    if (std::any_of(initialSnapshot.data.clips.begin(), initialSnapshot.data.clips.end(),
                    [&clipId](const arrangement::Clip& clip) {
                        return arrangement::clipId(clip) == clipId;
                    })) {
        error = "recording take " + takeId + " clip " + clipId + " already exists";
        status = 409;
        return false;
    }

    if (static_cast<int>(initialSnapshot.data.clips.size()) >= arrangement::maxClips) {
        error = "arrangement can hold at most " + std::to_string(arrangement::maxClips) + " clips";
        status = 400;
        return false;
    }

    const auto mediaDirectory = recording::mediaDirectoryForProjectPath(project);

    if (!mediaDirectory.isDirectory() && !mediaDirectory.createDirectory()) {
        error = "cannot create the project media directory: " +
                mediaDirectory.getFullPathName().toStdString();
        return false;
    }

    const auto mediaWav = mediaDirectory.getChildFile(juce::String(assetId) + ".wav");
    const auto mediaPeaks = mediaDirectory.getChildFile(juce::String(assetId) + ".peaks.json");
    const int peakBucketFrames = std::clamp(source.peakBucketFrames, 1, 65536);

    recording::AudioAssetDecodeRequest request;
    request.assetId = assetId;
    request.wavPath = sourceWav.getFullPathName().toStdString();
    request.expectedChannels = info.channels;
    request.expectedSampleRate = info.sampleRate;
    request.expectedFrames = info.frames;
    request.peakBucketFrames = peakBucketFrames;
    request.projectSampleRate = info.sampleRate;

    recording::AudioAssetDecodeResult decoded;
    std::string decodeError;

    if (!recording::decodeAudioAsset(request, decoded, decodeError)) {
        error = "could not recover recording take " + takeId + ": " + decodeError;
        return false;
    }

    if (!copyFileAtomic(sourceWav, mediaWav, error)) return false;

    if (!recording::writePeaksFile(mediaPeaks.getFullPathName().toStdString(), peakBucketFrames,
                                   info.channels, decoded.peaks, error)) {
        mediaWav.deleteFile();
        return false;
    }

    const double bpm = std::isfinite(source.recordedBpm)
                           ? std::clamp(source.recordedBpm, arrangement::minRecordedBpm,
                                        arrangement::maxRecordedBpm)
                           : 120.0;
    const auto lengthSamples = info.frames;
    const auto lengthTicks = ticksForSamples(lengthSamples, info.sampleRate, bpm);
    const auto startTick =
        std::clamp<std::int64_t>(source.startTick, 0, arrangement::maxTimelineTicks);

    arrangement::AudioClip clip;
    clip.id = clipId;
    clip.trackId = resolvedTrack->id;
    clip.startTick = startTick;
    clip.lengthTicks = lengthTicks;
    clip.assetId = assetId;
    clip.sourceOffsetSamples = 0;
    clip.lengthSamples = lengthSamples;
    clip.recordedSampleRate = info.sampleRate;
    clip.recordedBpm = bpm;
    clip.gainDb = std::isfinite(source.gainDb)
                      ? std::clamp(source.gainDb, arrangement::minGainDb, arrangement::maxGainDb)
                      : 0.0;
    clip.fadeInTicks = std::clamp<std::int64_t>(source.fadeInTicks, 0, lengthTicks);
    clip.fadeOutTicks =
        std::clamp<std::int64_t>(source.fadeOutTicks, 0, lengthTicks - clip.fadeInTicks);
    clip.name = source.name.empty() ? "Audio Take 1" : source.name;
    clip.colour =
        arrangement::isHexColour(source.colour) ? source.colour : arrangement::defaultClipColour;
    clip.muted = source.muted;

    arrangement::ArrangementSnapshot appliedSnapshot;
    bool applied = false;
    std::string applyError;
    int applyStatus = 400;

    for (int attempt = 0; attempt < 8; ++attempt) {
        const auto snapshot = arrangementModel.snapshot();

        if (arrangementModel.apply(
                static_cast<std::int64_t>(snapshot.revision),
                [&clip](arrangement::ArrangementData& next, std::string& mutationError,
                        int& mutationStatus) {
                    if (static_cast<int>(next.clips.size()) >= arrangement::maxClips) {
                        mutationStatus = 400;
                        mutationError = "arrangement can hold at most " +
                                        std::to_string(arrangement::maxClips) + " clips";
                        return false;
                    }

                    const bool duplicate =
                        std::any_of(next.clips.begin(), next.clips.end(),
                                    [&clip](const arrangement::Clip& candidate) {
                                        return arrangement::clipId(candidate) == clip.id;
                                    });

                    if (duplicate) {
                        mutationStatus = 409;
                        mutationError = "clip " + clip.id + " already exists";
                        return false;
                    }

                    next.clips.push_back(clip);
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

    if (!applied) {
        mediaWav.deleteFile();
        mediaPeaks.deleteFile();
        error = "could not add the recovered clip to the arrangement: " +
                (applyError.empty() ? std::string("arrangement command was rejected") : applyError);
        status = applyStatus >= 400 ? applyStatus : 400;
        return false;
    }

    const auto now = juce::Time::currentTimeMillis();
    recording::AudioAsset asset;
    asset.summary.id = assetId;
    asset.summary.trackId = resolvedTrack->id;
    asset.summary.clipId = clipId;
    asset.summary.projectPath = project;
    asset.summary.wavPath = mediaWav.getFullPathName().toStdString();
    asset.summary.peaksPath = mediaPeaks.getFullPathName().toStdString();
    asset.summary.format = "wav-float32";
    asset.summary.recordedSampleRate = info.sampleRate;
    asset.summary.recordedBpm = bpm;
    asset.summary.channels = info.channels;
    asset.summary.lengthSamples = lengthSamples;
    asset.summary.peakBucketFrames = peakBucketFrames;
    asset.summary.status = "finalized";
    asset.summary.createdAtMs = source.startedAtMs > 0 ? source.startedAtMs : now;
    asset.peaks = decoded.peaks;
    asset.summary.peakCount = static_cast<int>(asset.peaks.size());
    audioAssets.add(std::move(asset));
    refreshArrangementPlayback();

    bool journalSaved = false;
    std::string journalError;

    {
        const std::lock_guard<std::mutex> spoolLock(spoolMutex);
        auto* take = recording::findSpoolTake(spoolJournal, takeId);

        if (take != nullptr) {
            const auto previous = *take;
            take->status = "finalized";
            take->error.clear();
            take->projectPath = project;
            take->trackId = resolvedTrack->id;
            take->slot = resolvedTrack->slot;
            take->clipId = clipId;
            take->assetId = assetId;
            take->wavPath = mediaWav.getFullPathName().toStdString();
            take->peaksPath = mediaPeaks.getFullPathName().toStdString();
            take->startTick = startTick;
            take->lengthSamples = lengthSamples;
            take->lengthTicks = lengthTicks;
            take->framesCaptured = std::max(
                take->framesCaptured, lengthSamples + std::max<std::int64_t>(0, take->trimSamples));
            take->recordedSampleRate = info.sampleRate;
            take->recordedBpm = bpm;
            take->channels = info.channels;
            take->colour = clip.colour;
            take->name = clip.name;
            take->gainDb = clip.gainDb;
            take->fadeInTicks = clip.fadeInTicks;
            take->fadeOutTicks = clip.fadeOutTicks;
            take->muted = clip.muted;
            take->updatedAtMs = now;
            take->recoverable = false;

            if (recording::saveSpoolJournal(spoolDirectory, spoolJournal, journalError)) {
                spoolJournalExists = true;
                journalSaved = true;
            } else {
                *take = previous;
                spoolError = journalError;
            }
        }
    }

    if (!journalSaved) {
        for (int attempt = 0; attempt < 8; ++attempt) {
            const auto snapshot = arrangementModel.snapshot();
            arrangement::ArrangementSnapshot rolledBack;
            std::string rollbackError;
            int rollbackStatus = 400;

            if (arrangementModel.apply(
                    static_cast<std::int64_t>(snapshot.revision),
                    [&clipId](arrangement::ArrangementData& next, std::string& mutationError,
                              int& mutationStatus) {
                        const auto found =
                            std::find_if(next.clips.begin(), next.clips.end(),
                                         [&clipId](const arrangement::Clip& candidate) {
                                             return arrangement::clipId(candidate) == clipId;
                                         });

                        if (found == next.clips.end()) {
                            mutationStatus = 400;
                            mutationError = "recovered clip is missing";
                            return false;
                        }

                        next.clips.erase(found);
                        return true;
                    },
                    rolledBack, rollbackError, rollbackStatus)) {
                break;
            }

            if (rollbackStatus != 409) break;
        }

        audioAssets.remove(assetId);
        refreshArrangementPlayback();
        mediaWav.deleteFile();
        mediaPeaks.deleteFile();
        error = "could not update the recording spool journal: " +
                (journalError.empty() ? std::string("write failed") : journalError);
        status = 400;
        return false;
    }

    if (recording::isDirectChildOf(sourceWav, spoolDirectory)) sourceWav.deleteFile();

    const juce::File sourcePeaks{juce::String(source.peaksPath)};

    if (recording::isDirectChildOf(sourcePeaks, spoolDirectory)) sourcePeaks.deleteFile();

    status = 200;
    error.clear();
    return true;
}

bool Session::discardSpoolTake(const std::string& takeId, std::string& error, int& status) {
    error.clear();
    status = 400;
    const std::lock_guard<std::mutex> operationLock(recordingOperationMutex);

    if (isRecordingActive()) {
        error =
            "cannot discard a recording take while recording is in progress; stop recording "
            "first";
        status = 409;
        return false;
    }

    std::lock_guard<std::mutex> spoolLock(spoolMutex);

    if (spoolDirectoryPath.empty()) loadSpoolLocked();

    const auto directory = juce::File(juce::String(spoolDirectoryPath));
    const auto* take = recording::findSpoolTake(spoolJournal, takeId);

    if (take == nullptr) {
        error = "unknown recording take: " + takeId;
        status = 404;
        return false;
    }

    if (take->status == "finalized") {
        error = "recording take " + takeId + " is already finalized and cannot be discarded";
        status = 409;
        return false;
    }

    if (take->status == "recording") {
        error = "recording take " + takeId + " is still active";
        status = 409;
        return false;
    }

    if (projectPath.empty()) {
        error = "no project is open";
        status = 409;
        return false;
    }

    if (!recording::spoolTakeMatchesProject(take->projectPath, projectPath)) {
        error = "recording take " + takeId + " belongs to a different project";
        status = 409;
        return false;
    }

    const auto wavPath = take->wavPath;
    const auto peaksPath = take->peaksPath;
    recording::SpoolJournal next;
    next.version = spoolJournal.version;
    next.projectPath = spoolJournal.projectPath;

    for (const auto& entry : spoolJournal.takes)
        if (entry.takeId != takeId) next.takes.push_back(entry);

    std::string journalError;

    if (!recording::saveSpoolJournal(directory, next, journalError)) {
        spoolError = journalError;
        error = "could not update the recording spool journal: " + journalError;
        status = 400;
        return false;
    }

    spoolJournal = std::move(next);
    spoolJournalExists = true;

    const juce::File wavFile{juce::String(wavPath)};

    if (recording::isDirectChildOf(wavFile, directory)) wavFile.deleteFile();

    const juce::File peaksFile{juce::String(peaksPath)};

    if (recording::isDirectChildOf(peaksFile, directory)) peaksFile.deleteFile();

    status = 200;
    error.clear();
    return true;
}

}  // namespace ihub
