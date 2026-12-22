#include "WavFloatFile.h"

#include <algorithm>
#include <fstream>

namespace ihub::recording {

namespace {

std::uint32_t readU32(const unsigned char* bytes) noexcept {
    return static_cast<std::uint32_t>(bytes[0]) | (static_cast<std::uint32_t>(bytes[1]) << 8) |
           (static_cast<std::uint32_t>(bytes[2]) << 16) |
           (static_cast<std::uint32_t>(bytes[3]) << 24);
}

std::uint16_t readU16(const unsigned char* bytes) noexcept {
    return static_cast<std::uint16_t>(static_cast<std::uint16_t>(bytes[0]) |
                                      (static_cast<std::uint16_t>(bytes[1]) << 8));
}

void writeU32(unsigned char* bytes, std::uint32_t value) noexcept {
    bytes[0] = static_cast<unsigned char>(value & 0xFF);
    bytes[1] = static_cast<unsigned char>((value >> 8) & 0xFF);
    bytes[2] = static_cast<unsigned char>((value >> 16) & 0xFF);
    bytes[3] = static_cast<unsigned char>((value >> 24) & 0xFF);
}

struct HeaderInfo {
    bool valid = false;
    int channels = 0;
    int bits = 0;
    double sampleRate = 0.0;
    std::int64_t frames = 0;
};

HeaderInfo readHeader(const std::string& path) {
    HeaderInfo info;
    std::ifstream stream(path, std::ios::binary | std::ios::ate);

    if (!stream.is_open()) return info;

    const auto fileSize = static_cast<std::int64_t>(stream.tellg());
    stream.seekg(0, std::ios::beg);

    unsigned char header[44]{};

    if (fileSize < 44 || !stream.read(reinterpret_cast<char*>(header), sizeof(header))) return info;

    if (std::string(reinterpret_cast<char*>(header), 4) != "RIFF") return info;
    if (std::string(reinterpret_cast<char*>(header + 8), 4) != "WAVE") return info;
    if (std::string(reinterpret_cast<char*>(header + 12), 4) != "fmt ") return info;
    if (std::string(reinterpret_cast<char*>(header + 36), 4) != "data") return info;

    const int channels = static_cast<int>(readU16(header + 22));
    const int bits = static_cast<int>(readU16(header + 34));
    const auto sampleRate = static_cast<double>(readU32(header + 24));
    const int bytesPerSample = bits > 0 ? bits / 8 : 4;
    const auto bytesPerFrame =
        static_cast<std::int64_t>(std::max(1, channels)) * std::max(1, bytesPerSample);

    if (channels <= 0 || bytesPerFrame <= 0) return info;

    const std::int64_t physicalBytes = std::max<std::int64_t>(0, fileSize - 44);

    info.valid = true;
    info.channels = channels;
    info.bits = bits;
    info.sampleRate = sampleRate;
    info.frames = physicalBytes / bytesPerFrame;
    return info;
}

}  // namespace

WavFloatInfo inspectWavFile(const std::string& path) {
    const auto header = readHeader(path);
    WavFloatInfo info;
    info.valid = header.valid;
    info.channels = header.channels;
    info.bits = header.bits;
    info.sampleRate = header.sampleRate;
    info.frames = header.frames;
    return info;
}

bool repairWavFileHeader(const std::string& path, WavFloatInfo* repaired) {
    const auto info = readHeader(path);

    if (!info.valid) return false;

    std::fstream stream(path, std::ios::binary | std::ios::in | std::ios::out);

    if (!stream.is_open()) return false;

    unsigned char header[44]{};

    if (!stream.read(reinterpret_cast<char*>(header), sizeof(header))) return false;

    stream.seekg(0, std::ios::end);
    const auto fileSize = static_cast<std::int64_t>(stream.tellg());

    if (fileSize < 44) return false;

    const int bytesPerSample = info.bits > 0 ? info.bits / 8 : 4;
    const auto bytesPerFrame =
        static_cast<std::int64_t>(info.channels) * std::max(1, bytesPerSample);
    const auto frames = (fileSize - 44) / bytesPerFrame;
    const auto dataBytes = static_cast<std::uint32_t>(frames * bytesPerFrame);

    writeU32(header + 4, 36u + dataBytes);
    writeU32(header + 40, dataBytes);
    stream.seekp(0, std::ios::beg);
    stream.write(reinterpret_cast<const char*>(header), sizeof(header));
    stream.flush();

    if (!stream.good()) return false;

    if (repaired != nullptr) {
        *repaired = inspectWavFile(path);
        repaired->frames = frames;
    }

    return true;
}

}  // namespace ihub::recording
