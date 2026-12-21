#pragma once

#include <cstdint>
#include <fstream>
#include <string>

namespace ihub::recording {

class WavFloatWriter final {
public:
    bool open(const std::string& path, double sampleRate, int channels, std::string& error);
    bool writeInterleaved(const float* samples, std::size_t frames, std::string& error);
    bool resetData(std::string& error);
    bool patchHeader(std::string& error);
    void close();

    bool isOpen() const noexcept { return stream.is_open(); }
    std::uint64_t framesWritten() const noexcept { return frames; }
    int getChannels() const noexcept { return channels; }
    double getSampleRate() const noexcept { return sampleRate; }

private:
    void writeHeaderBytes(std::uint8_t* header) const noexcept;

    std::string path;
    std::ofstream stream;
    double sampleRate = 48000.0;
    int channels = 2;
    std::uint64_t frames = 0;
};

}  // namespace ihub::recording
