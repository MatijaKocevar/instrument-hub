#include "WavFloatWriter.h"

#include <cstring>

namespace ihub::recording {

namespace {

void putU16(std::uint8_t* destination, std::uint16_t value) noexcept {
    destination[0] = static_cast<std::uint8_t>(value & 0xFF);
    destination[1] = static_cast<std::uint8_t>((value >> 8) & 0xFF);
}

void putU32(std::uint8_t* destination, std::uint32_t value) noexcept {
    destination[0] = static_cast<std::uint8_t>(value & 0xFF);
    destination[1] = static_cast<std::uint8_t>((value >> 8) & 0xFF);
    destination[2] = static_cast<std::uint8_t>((value >> 16) & 0xFF);
    destination[3] = static_cast<std::uint8_t>((value >> 24) & 0xFF);
}

}  // namespace

void WavFloatWriter::writeHeaderBytes(std::uint8_t* header) const noexcept {
    const auto dataBytes =
        static_cast<std::uint32_t>(frames * static_cast<std::uint64_t>(channels) * sizeof(float));
    const auto rate = static_cast<std::uint32_t>(sampleRate);
    const auto blockAlign = static_cast<std::uint16_t>(channels * sizeof(float));
    const auto byteRate = static_cast<std::uint32_t>(static_cast<std::uint64_t>(rate) *
                                                     static_cast<std::uint64_t>(blockAlign));

    std::memcpy(header + 0, "RIFF", 4);
    putU32(header + 4, 36u + dataBytes);
    std::memcpy(header + 8, "WAVE", 4);
    std::memcpy(header + 12, "fmt ", 4);
    putU32(header + 16, 16u);
    putU16(header + 20, 3u);
    putU16(header + 22, static_cast<std::uint16_t>(channels));
    putU32(header + 24, rate);
    putU32(header + 28, byteRate);
    putU16(header + 32, blockAlign);
    putU16(header + 34, 32u);
    std::memcpy(header + 36, "data", 4);
    putU32(header + 40, dataBytes);
}

bool WavFloatWriter::open(const std::string& newPath, double newSampleRate, int newChannels,
                          std::string& error) {
    close();

    path = newPath;
    sampleRate = newSampleRate > 0.0 ? newSampleRate : 48000.0;
    channels = newChannels > 0 ? newChannels : 2;
    frames = 0;

    stream.open(path, std::ios::binary | std::ios::trunc);

    if (!stream.is_open()) {
        error = "could not create WAV file: " + path;
        return false;
    }

    if (!patchHeader(error)) {
        close();
        return false;
    }

    return true;
}

bool WavFloatWriter::writeInterleaved(const float* samples, std::size_t frameCount,
                                      std::string& error) {
    if (!stream.is_open()) {
        error = "WAV file is not open";
        return false;
    }

    if (samples == nullptr || frameCount == 0) return true;

    stream.seekp(0, std::ios::end);
    stream.write(reinterpret_cast<const char*>(samples),
                 static_cast<std::streamsize>(frameCount * static_cast<std::size_t>(channels) *
                                              sizeof(float)));

    if (!stream.good()) {
        error = "could not write WAV data: " + path;
        return false;
    }

    frames += frameCount;
    return true;
}

bool WavFloatWriter::resetData(std::string& error) {
    stream.close();
    stream.clear();
    stream.open(path, std::ios::binary | std::ios::trunc);

    if (!stream.is_open()) {
        error = "could not restart WAV file: " + path;
        return false;
    }

    frames = 0;
    return patchHeader(error);
}

bool WavFloatWriter::patchHeader(std::string& error) {
    if (!stream.is_open()) {
        error = "WAV file is not open";
        return false;
    }

    std::uint8_t header[44]{};
    writeHeaderBytes(header);
    stream.seekp(0, std::ios::beg);
    stream.write(reinterpret_cast<const char*>(header), sizeof(header));
    stream.seekp(0, std::ios::end);
    stream.flush();

    if (!stream.good()) {
        error = "could not finalize WAV header: " + path;
        return false;
    }

    return true;
}

void WavFloatWriter::close() {
    if (stream.is_open()) {
        stream.flush();
        stream.close();
    }

    stream.clear();
}

}  // namespace ihub::recording
