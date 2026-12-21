#pragma once

#include <cstdint>
#include <string>
#include <vector>

namespace ihub::recording {

inline constexpr int defaultPeakBucketFrames = 256;

struct WaveformPeak {
    float minimum = 0.0f;
    float maximum = 0.0f;
};

class WaveformPeakAccumulator final {
public:
    WaveformPeakAccumulator(int bucketFrames, int channels);

    void reset() noexcept;
    void pushFrame(float left, float right) noexcept;
    std::vector<WaveformPeak> finish();

    int getBucketFrames() const noexcept { return bucketFrames; }

private:
    void flushBucket() noexcept;

    int bucketFrames = defaultPeakBucketFrames;
    int channels = 2;
    int framesInBucket = 0;
    bool hasValue = false;
    float bucketMinimum = 0.0f;
    float bucketMaximum = 0.0f;
    std::vector<WaveformPeak> buckets;
};

bool writePeaksFile(const std::string& path, int bucketFrames, int channels,
                    const std::vector<WaveformPeak>& peaks, std::string& error);

bool readPeaksFile(const std::string& path, int& bucketFrames, int& channels,
                   std::vector<WaveformPeak>& peaks, std::string& error);

}  // namespace ihub::recording
