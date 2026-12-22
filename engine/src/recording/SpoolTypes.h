#pragma once

#include <cstdint>
#include <string>
#include <vector>

namespace ihub::recording {

struct SpoolTake {
    std::string takeId;
    std::string status = "recording";
    std::string projectPath;
    std::string trackId;
    int slot = -1;
    std::string clipId;
    std::string assetId;
    std::string wavPath;
    std::string peaksPath;
    std::int64_t startTick = 0;
    std::int64_t lengthTicks = 0;
    std::int64_t lengthSamples = 0;
    std::int64_t framesCaptured = 0;
    double recordedSampleRate = 48000.0;
    double recordedBpm = 120.0;
    int channels = 2;
    int peakBucketFrames = 256;
    std::uint64_t droppedFrames = 0;
    bool glitch = false;
    std::int64_t trimSamples = 0;
    std::string name;
    std::string colour = "#5a6478";
    double gainDb = 0.0;
    std::int64_t fadeInTicks = 0;
    std::int64_t fadeOutTicks = 0;
    bool muted = false;
    std::string error;
    std::int64_t startedAtMs = 0;
    std::int64_t updatedAtMs = 0;
    bool recoverable = false;
};

struct SpoolState {
    std::string projectPath;
    std::string directory;
    std::string journalPath;
    bool journalExists = false;
    std::vector<SpoolTake> takes;
    int recoverableTakes = 0;
};

}  // namespace ihub::recording
