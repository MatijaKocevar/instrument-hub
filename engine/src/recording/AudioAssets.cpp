#include "AudioAssets.h"

#include <juce_core/juce_core.h>

#include <algorithm>
#include <cmath>
#include <utility>

namespace ihub::recording {

namespace {

bool fileExists(const std::string& path) {
    return !path.empty() && juce::File(juce::String(path)).existsAsFile();
}

std::string mediaEntryFor(const std::string& assetId) { return "media/" + assetId + ".wav"; }

}  // namespace

AudioAssetStore::AudioAssetStore() {
    worker = std::thread([this] { workerLoop(); });
}

AudioAssetStore::~AudioAssetStore() {
    {
        const std::lock_guard<std::mutex> lock(mutex);
        stopping = true;
        queue.clear();
    }

    condition.notify_all();

    if (worker.joinable()) worker.join();
}

void AudioAssetStore::clear() {
    {
        const std::lock_guard<std::mutex> lock(mutex);
        assets.clear();
        queue.clear();
        nextGeneration += 1;
    }

    changeRevision.fetch_add(1, std::memory_order_acq_rel);
}

double AudioAssetStore::getProjectSampleRate() const noexcept {
    const std::lock_guard<std::mutex> lock(mutex);
    return projectSampleRate;
}

void AudioAssetStore::setProjectSampleRate(double newSampleRate) {
    if (!std::isfinite(newSampleRate) || newSampleRate < 1000.0 || newSampleRate > 768000.0) return;

    const std::lock_guard<std::mutex> lock(mutex);

    if (std::abs(newSampleRate - projectSampleRate) <= 0.5) return;

    projectSampleRate = newSampleRate;
    bool changed = false;

    for (auto& record : assets) {
        if (record.asset.summary.status != "finalized" || record.asset.summary.wavPath.empty())
            continue;

        record.asset.pcm.reset();
        record.asset.summary.decodeStatus = "loading";
        record.asset.summary.playbackSampleRate = 0.0;
        record.asset.summary.error.clear();
        record.generation = nextGeneration++;
        enqueueLocked(record);
        changed = true;
    }

    if (changed) changeRevision.fetch_add(1, std::memory_order_acq_rel);
}

void AudioAssetStore::replaceLocked(const std::string& assetId, Record record) {
    const auto found = std::find_if(assets.begin(), assets.end(), [&assetId](const Record& item) {
        return item.asset.summary.id == assetId;
    });

    if (found != assets.end()) {
        *found = std::move(record);
        return;
    }

    assets.push_back(std::move(record));
}

void AudioAssetStore::enqueueLocked(Record& record) {
    Job job;
    job.generation = record.generation;
    job.request.assetId = record.asset.summary.id;
    job.request.wavPath = record.asset.summary.wavPath;
    job.request.expectedChannels = record.asset.summary.channels;
    job.request.expectedSampleRate = record.asset.summary.recordedSampleRate;
    job.request.expectedFrames = record.asset.summary.lengthSamples;
    job.request.peakBucketFrames = record.asset.summary.peakBucketFrames;
    job.request.projectSampleRate = projectSampleRate;
    job.request.existingPeaks = record.asset.peaks;
    queue.push_back(std::move(job));
    condition.notify_one();
}

void AudioAssetStore::add(AudioAsset asset) {
    const auto id = asset.summary.id;

    if (id.empty()) return;

    asset.summary.mediaEntry = mediaEntryFor(id);
    asset.summary.recordedSampleRate =
        asset.summary.recordedSampleRate > 0.0 ? asset.summary.recordedSampleRate : 48000.0;
    asset.summary.recordedBpm = asset.summary.recordedBpm > 0.0 ? asset.summary.recordedBpm : 120.0;
    asset.summary.channels = std::clamp(asset.summary.channels, 1, 2);
    asset.pcm.reset();

    {
        const std::lock_guard<std::mutex> lock(mutex);
        Record record;
        record.asset = std::move(asset);
        record.generation = nextGeneration++;

        if (record.asset.summary.status == "finalized") {
            if (fileExists(record.asset.summary.wavPath)) {
                record.asset.summary.decodeStatus = "loading";
                record.asset.summary.error.clear();
                record.asset.summary.playbackSampleRate = 0.0;
                enqueueLocked(record);
            } else {
                record.asset.summary.decodeStatus = "error";
                record.asset.summary.error =
                    "audio media file is missing: " + record.asset.summary.wavPath;
            }
        } else {
            record.asset.summary.decodeStatus = "error";
            if (record.asset.summary.error.empty())
                record.asset.summary.error = "audio asset is not finalized";
        }

        replaceLocked(id, std::move(record));
    }

    changeRevision.fetch_add(1, std::memory_order_acq_rel);
}

void AudioAssetStore::addRecord(const AudioAssetRecord& record) {
    AudioAsset asset;
    asset.summary.id = record.id;
    asset.summary.trackId = record.trackId;
    asset.summary.clipId = record.clipId;
    asset.summary.wavPath = record.wavPath;
    asset.summary.peaksPath = record.peaksPath;
    asset.summary.format = record.format.empty() ? "wav-float32" : record.format;
    asset.summary.recordedSampleRate = record.recordedSampleRate;
    asset.summary.recordedBpm = record.recordedBpm;
    asset.summary.channels = record.channels;
    asset.summary.lengthSamples = record.lengthSamples;
    asset.summary.peakBucketFrames = record.peakBucketFrames;
    asset.summary.status = "finalized";
    asset.summary.decodeStatus = "loading";
    asset.summary.createdAtMs = 0;
    asset.peaks = record.peaks;
    asset.summary.peakCount = static_cast<int>(asset.peaks.size());
    add(std::move(asset));
}

void AudioAssetStore::ensureReferenced(const std::string& assetId, const std::string& clipId,
                                       const std::string& trackId) {
    if (assetId.empty()) return;

    {
        const std::lock_guard<std::mutex> lock(mutex);
        const bool exists = std::any_of(
            assets.begin(), assets.end(),
            [&assetId](const Record& item) { return item.asset.summary.id == assetId; });

        if (exists) return;

        Record record;
        record.generation = nextGeneration++;
        record.asset.summary.id = assetId;
        record.asset.summary.trackId = trackId;
        record.asset.summary.clipId = clipId;
        record.asset.summary.mediaEntry = mediaEntryFor(assetId);
        record.asset.summary.status = "failed";
        record.asset.summary.decodeStatus = "error";
        record.asset.summary.error = "audio asset " + assetId + " is not available in this project";
        record.asset.summary.channels = 1;
        assets.push_back(std::move(record));
    }

    changeRevision.fetch_add(1, std::memory_order_acq_rel);
}

void AudioAssetStore::updateMediaPaths(const std::string& assetId, const std::string& wavPath,
                                       const std::string& peaksPath) {
    const std::lock_guard<std::mutex> lock(mutex);

    for (auto& record : assets) {
        if (record.asset.summary.id != assetId) continue;

        record.asset.summary.wavPath = wavPath;
        record.asset.summary.peaksPath = peaksPath;
        return;
    }
}

bool AudioAssetStore::remove(const std::string& assetId) {
    bool removed = false;

    {
        const std::lock_guard<std::mutex> lock(mutex);
        const auto newEnd = std::remove_if(
            assets.begin(), assets.end(),
            [&assetId](const Record& item) { return item.asset.summary.id == assetId; });

        if (newEnd != assets.end()) {
            assets.erase(newEnd, assets.end());
            ++nextGeneration;
            removed = true;
        }
    }

    if (removed) changeRevision.fetch_add(1, std::memory_order_acq_rel);

    return removed;
}

bool AudioAssetStore::find(const std::string& assetId, AudioAsset& out) const {
    const std::lock_guard<std::mutex> lock(mutex);
    const auto found = std::find_if(assets.begin(), assets.end(), [&assetId](const Record& item) {
        return item.asset.summary.id == assetId;
    });

    if (found == assets.end()) return false;

    out = found->asset;
    out.summary.peakCount = static_cast<int>(out.peaks.size());
    return true;
}

std::vector<AudioAssetSummary> AudioAssetStore::listSummaries() const {
    const std::lock_guard<std::mutex> lock(mutex);
    std::vector<AudioAssetSummary> result;
    result.reserve(assets.size());

    for (const auto& record : assets) result.push_back(record.asset.toSummary());

    return result;
}

std::vector<AudioAsset> AudioAssetStore::listAll() const {
    const std::lock_guard<std::mutex> lock(mutex);
    std::vector<AudioAsset> result;
    result.reserve(assets.size());

    for (const auto& record : assets) result.push_back(record.asset);

    return result;
}

std::vector<AudioAssetPcmBinding> AudioAssetStore::playbackBindings() const {
    const std::lock_guard<std::mutex> lock(mutex);
    std::vector<AudioAssetPcmBinding> result;

    for (const auto& record : assets) {
        if (record.asset.summary.decodeStatus != "ready" || record.asset.pcm == nullptr) continue;

        AudioAssetPcmBinding binding;
        binding.id = record.asset.summary.id;
        binding.pcm = record.asset.pcm;
        result.push_back(std::move(binding));
    }

    return result;
}

bool AudioAssetStore::getDecodeState(const std::string& assetId, std::string& decodeStatus,
                                     std::string& error) const {
    const std::lock_guard<std::mutex> lock(mutex);
    const auto found = std::find_if(assets.begin(), assets.end(), [&assetId](const Record& item) {
        return item.asset.summary.id == assetId;
    });

    if (found == assets.end()) return false;

    decodeStatus = found->asset.summary.decodeStatus;
    error = found->asset.summary.error;
    return true;
}

std::uint64_t AudioAssetStore::getChangeRevision() const noexcept {
    return changeRevision.load(std::memory_order_acquire);
}

void AudioAssetStore::workerLoop() {
    for (;;) {
        Job job;
        double rate = 48000.0;

        {
            std::unique_lock<std::mutex> lock(mutex);
            condition.wait(lock, [this] { return stopping || !queue.empty(); });

            if (stopping && queue.empty()) return;
            if (queue.empty()) continue;

            job = std::move(queue.front());
            queue.pop_front();
            rate = projectSampleRate;
        }

        job.request.projectSampleRate = rate;
        AudioAssetDecodeResult decoded;
        std::string error;
        const bool success = decodeAudioAsset(job.request, decoded, error);

        {
            const std::lock_guard<std::mutex> lock(mutex);
            if (stopping) return;

            const auto found =
                std::find_if(assets.begin(), assets.end(), [&job](const Record& item) {
                    return item.asset.summary.id == job.request.assetId &&
                           item.generation == job.generation;
                });

            if (found == assets.end()) continue;

            auto& asset = found->asset;

            if (!success) {
                asset.pcm.reset();
                asset.summary.decodeStatus = "error";
                asset.summary.playbackSampleRate = 0.0;
                asset.summary.error = error;
            } else {
                std::size_t totalBytes = decoded.pcm != nullptr ? decoded.pcm->byteSize() : 0;

                for (const auto& record : assets) {
                    if (&record == &*found || record.asset.pcm == nullptr) continue;
                    totalBytes += record.asset.pcm->byteSize();
                }

                if (totalBytes > ihub::media::maximumCacheDecodedBytes) {
                    asset.pcm.reset();
                    asset.summary.decodeStatus = "error";
                    asset.summary.playbackSampleRate = 0.0;
                    asset.summary.error = "audio asset cache budget (512 MiB) exceeded; asset " +
                                          asset.summary.id + " was not loaded";
                } else {
                    asset.pcm = decoded.pcm;
                    asset.summary.decodeStatus = "ready";
                    asset.summary.playbackSampleRate = decoded.pcm->sampleRate;
                    asset.summary.error.clear();

                    if (asset.peaks.empty()) asset.peaks = std::move(decoded.peaks);

                    asset.summary.peakCount = static_cast<int>(asset.peaks.size());
                }
            }
        }

        changeRevision.fetch_add(1, std::memory_order_acq_rel);
    }
}

}  // namespace ihub::recording
