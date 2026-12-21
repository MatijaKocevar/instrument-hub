#include "Session.h"

#include "recording/MediaPaths.h"
#include "recording/WaveformPeaks.h"

#include <algorithm>
#include <set>
#include <string>
#include <utility>

namespace ihub {

bool Session::loadAudioAssets(const std::vector<recording::AudioAssetRecord>& records,
                              std::string& error) {
    audioAssets.clear();

    for (const auto& record : records) audioAssets.addRecord(record);

    audioAssetsPolledRevision.store(0, std::memory_order_release);
    error.clear();
    return true;
}

bool Session::captureAudioAssetsForProject(const std::string& projectFilePath,
                                           std::vector<recording::AudioAssetRecord>& out,
                                           std::string& error) {
    out.clear();
    const auto domain = arrangementModel.snapshot();

    std::vector<std::string> referenced;

    for (const auto& clip : domain.data.clips) {
        const auto* audio = std::get_if<arrangement::AudioClip>(&clip);
        if (audio == nullptr) continue;

        if (std::find(referenced.begin(), referenced.end(), audio->assetId) != referenced.end())
            continue;

        referenced.push_back(audio->assetId);
    }

    if (referenced.empty()) {
        error.clear();
        return true;
    }

    const auto directory = recording::mediaDirectoryForProjectPath(projectFilePath);

    if (!directory.exists() && !directory.createDirectory()) {
        error = "cannot create the project media directory: " +
                directory.getFullPathName().toStdString();
        return false;
    }

    for (const auto& assetId : referenced) {
        recording::AudioAsset asset;

        if (!audioAssets.find(assetId, asset)) continue;

        const auto& summary = asset.summary;

        if (summary.wavPath.empty() || !juce::File(juce::String(summary.wavPath)).existsAsFile()) {
            if (summary.status != "finalized" || summary.decodeStatus == "error") continue;

            error = "audio asset " + assetId + " media file is missing: " + summary.wavPath;
            return false;
        }

        const juce::File sourceFile(juce::String(summary.wavPath));
        const auto destinationFile = directory.getChildFile(juce::String(assetId) + ".wav");

        if (sourceFile.getFullPathName() != destinationFile.getFullPathName()) {
            if (!destinationFile.existsAsFile() ||
                destinationFile.getSize() != sourceFile.getSize()) {
                const auto temporary = directory.getChildFile(juce::String(assetId) + ".wav.tmp");
                temporary.deleteFile();

                if (!sourceFile.copyFileTo(temporary)) {
                    temporary.deleteFile();
                    error = "could not copy audio media to project storage: " +
                            destinationFile.getFullPathName().toStdString();
                    return false;
                }

                if (!temporary.replaceFileIn(destinationFile)) {
                    temporary.deleteFile();
                    error = "could not store project audio media: " +
                            destinationFile.getFullPathName().toStdString();
                    return false;
                }
            }
        }

        recording::AudioAssetRecord record;
        record.id = assetId;
        record.trackId = summary.trackId;
        record.clipId = summary.clipId;
        record.format = "wav-float32";
        record.recordedSampleRate = summary.recordedSampleRate;
        record.recordedBpm = summary.recordedBpm;
        record.channels = summary.channels;
        record.lengthSamples = summary.lengthSamples;
        record.peakBucketFrames = summary.peakBucketFrames;
        record.wavPath = destinationFile.getFullPathName().toStdString();
        record.peaksPath = directory.getChildFile(juce::String(assetId) + ".peaks.json")
                               .getFullPathName()
                               .toStdString();

        if (!asset.peaks.empty()) {
            record.peaks = asset.peaks;
        } else if (!summary.peaksPath.empty()) {
            int bucketFrames = record.peakBucketFrames;
            int channels = record.channels;
            std::vector<recording::WaveformPeak> loaded;
            std::string peaksError;

            if (recording::readPeaksFile(summary.peaksPath, bucketFrames, channels, loaded,
                                         peaksError)) {
                record.peakBucketFrames = bucketFrames;
                record.peaks = std::move(loaded);
            }
        }

        if (!record.peaks.empty()) {
            std::string peaksWriteError;
            (void)recording::writePeaksFile(record.peaksPath, record.peakBucketFrames,
                                            record.channels, record.peaks, peaksWriteError);
        }

        audioAssets.updateMediaPaths(assetId, record.wavPath, record.peaksPath);
        out.push_back(std::move(record));
    }

    error.clear();
    return true;
}

bool Session::pollAudioAssets() {
    const auto revision = audioAssets.getChangeRevision();
    const auto polled = audioAssetsPolledRevision.load(std::memory_order_acquire);

    if (revision == polled) return false;

    audioAssetsPolledRevision.store(revision, std::memory_order_release);
    refreshArrangementPlayback();
    return true;
}

bool Session::hasAudioClips() const {
    const auto domain = arrangementModel.snapshot();

    return std::any_of(domain.data.clips.begin(), domain.data.clips.end(),
                       [](const arrangement::Clip& clip) {
                           return std::holds_alternative<arrangement::AudioClip>(clip);
                       });
}

}  // namespace ihub
