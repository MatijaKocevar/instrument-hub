#pragma once

#include "WaveformPeaks.h"
#include "media/AudioPcmBuffer.h"

#include <cstdint>
#include <memory>
#include <string>
#include <vector>

namespace ihub::recording {

struct AudioAssetSummary {
    std::string id;
    std::string trackId;
    std::string clipId;
    std::string projectPath;
    std::string wavPath;
    std::string peaksPath;
    std::string mediaEntry;
    std::string format = "wav-float32";
    double recordedSampleRate = 48000.0;
    double recordedBpm = 120.0;
    int channels = 2;
    std::int64_t lengthSamples = 0;
    int peakBucketFrames = defaultPeakBucketFrames;
    int peakCount = 0;
    std::string status = "finalized";
    std::string decodeStatus = "loading";
    double playbackSampleRate = 0.0;
    std::string error;
    std::int64_t createdAtMs = 0;
};

struct AudioAsset {
    AudioAssetSummary summary;
    std::vector<WaveformPeak> peaks;
    std::shared_ptr<const ihub::media::AudioPcmBuffer> pcm;

    AudioAssetSummary toSummary() const {
        auto result = summary;
        result.peakCount = static_cast<int>(peaks.size());
        return result;
    }
};

struct AudioAssetRecord {
    std::string id;
    std::string trackId;
    std::string clipId;
    std::string format = "wav-float32";
    std::string wavPath;
    std::string peaksPath;
    double recordedSampleRate = 48000.0;
    double recordedBpm = 120.0;
    int channels = 2;
    std::int64_t lengthSamples = 0;
    int peakBucketFrames = defaultPeakBucketFrames;
    std::vector<WaveformPeak> peaks;
};

struct AudioAssetPcmBinding {
    std::string id;
    std::shared_ptr<const ihub::media::AudioPcmBuffer> pcm;
};

}  // namespace ihub::recording
