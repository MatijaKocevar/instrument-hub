#pragma once

#include <cstdint>
#include <string>

namespace ihub::recording {

struct WavFloatInfo {
    bool valid = false;
    int channels = 0;
    int bits = 0;
    double sampleRate = 0.0;
    std::int64_t frames = 0;
};

WavFloatInfo inspectWavFile(const std::string& path);

bool repairWavFileHeader(const std::string& path, WavFloatInfo* repaired = nullptr);

}  // namespace ihub::recording
