#pragma once

#include "AudioAssetTypes.h"

#include <memory>
#include <string>
#include <vector>

namespace ihub::recording {

struct AudioAssetDecodeRequest {
    std::string assetId;
    std::string wavPath;
    int expectedChannels = 0;
    double expectedSampleRate = 0.0;
    std::int64_t expectedFrames = 0;
    int peakBucketFrames = defaultPeakBucketFrames;
    double projectSampleRate = 48000.0;
    std::vector<WaveformPeak> existingPeaks;
};

struct AudioAssetDecodeResult {
    std::shared_ptr<const ihub::media::AudioPcmBuffer> pcm;
    std::vector<WaveformPeak> peaks;
    double sourceSampleRate = 0.0;
    int sourceChannels = 0;
    std::int64_t sourceFrames = 0;
};

bool decodeAudioAsset(const AudioAssetDecodeRequest& request, AudioAssetDecodeResult& result,
                      std::string& error);

}  // namespace ihub::recording
