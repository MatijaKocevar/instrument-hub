#pragma once

#include "AudioAssetLoader.h"
#include "AudioAssetTypes.h"

#include <atomic>
#include <condition_variable>
#include <cstdint>
#include <deque>
#include <mutex>
#include <string>
#include <thread>
#include <vector>

namespace ihub::recording {

class AudioAssetStore final {
public:
    AudioAssetStore();
    ~AudioAssetStore();

    AudioAssetStore(const AudioAssetStore&) = delete;
    AudioAssetStore& operator=(const AudioAssetStore&) = delete;

    void clear();

    void add(AudioAsset asset);

    void addRecord(const AudioAssetRecord& record);

    void ensureReferenced(const std::string& assetId, const std::string& clipId,
                          const std::string& trackId);

    void updateMediaPaths(const std::string& assetId, const std::string& wavPath,
                          const std::string& peaksPath);

    bool remove(const std::string& assetId);

    void setProjectSampleRate(double newSampleRate);

    double getProjectSampleRate() const noexcept;

    bool find(const std::string& assetId, AudioAsset& out) const;

    std::vector<AudioAssetSummary> listSummaries() const;

    std::vector<AudioAsset> listAll() const;

    std::vector<AudioAssetPcmBinding> playbackBindings() const;

    bool getDecodeState(const std::string& assetId, std::string& decodeStatus,
                        std::string& error) const;

    std::uint64_t getChangeRevision() const noexcept;

private:
    struct Record {
        AudioAsset asset;
        std::uint64_t generation = 0;
    };

    struct Job {
        AudioAssetDecodeRequest request;
        std::uint64_t generation = 0;
    };

    void enqueueLocked(Record& record);
    void replaceLocked(const std::string& assetId, Record record);
    void workerLoop();

    mutable std::mutex mutex;
    std::condition_variable condition;
    std::thread worker;
    bool stopping = false;
    std::deque<Job> queue;
    std::vector<Record> assets;
    double projectSampleRate = 48000.0;
    std::uint64_t nextGeneration = 1;
    std::atomic<std::uint64_t> changeRevision{0};
};

}  // namespace ihub::recording
