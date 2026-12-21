#pragma once

#include "WaveformPeaks.h"

#include <cstdint>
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
    std::string format = "wav-float32";
    double recordedSampleRate = 48000.0;
    double recordedBpm = 120.0;
    int channels = 2;
    std::int64_t lengthSamples = 0;
    int peakBucketFrames = defaultPeakBucketFrames;
    int peakCount = 0;
    std::string status = "finalized";
    std::string error;
    std::int64_t createdAtMs = 0;
};

struct AudioAsset {
    AudioAssetSummary summary;
    std::vector<WaveformPeak> peaks;

    AudioAssetSummary toSummary() const {
        auto result = summary;
        result.peakCount = static_cast<int>(peaks.size());
        return result;
    }
};

}  // namespace ihub::recording
