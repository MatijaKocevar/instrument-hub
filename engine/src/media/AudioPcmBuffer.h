#pragma once

#include <cstddef>
#include <cstdint>
#include <vector>

namespace ihub::media {

inline constexpr std::size_t maximumDecodedAssetBytes = 256ull * 1024ull * 1024ull;
inline constexpr std::size_t maximumCacheDecodedBytes = 512ull * 1024ull * 1024ull;

struct AudioPcmBuffer {
    int channels = 0;
    int frameCount = 0;
    double sampleRate = 48000.0;
    std::vector<float> samples;

    const float* channelData(int channel) const noexcept {
        if (channel < 0 || channel >= channels || frameCount <= 0) return nullptr;

        return samples.data() +
               static_cast<std::size_t>(channel) * static_cast<std::size_t>(frameCount);
    }

    std::size_t byteSize() const noexcept { return samples.size() * sizeof(float); }
};

}  // namespace ihub::media
