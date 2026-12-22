#pragma once

#include "AudioCaptureRing.h"
#include "WaveformPeaks.h"

#include <atomic>
#include <cstdint>
#include <functional>
#include <string>
#include <thread>
#include <vector>

namespace ihub::recording {

struct AudioTakeSetup {
    std::string assetId;
    std::string clipId;
    std::string trackId;
    int slot = -1;
    std::string projectPath;
    std::string wavPath;
    std::string peaksPath;
    double sampleRate = 48000.0;
    double bpm = 120.0;
    int channels = 2;
    std::int64_t clipStartTick = 0;
    bool loopEnabled = false;
    std::int64_t loopStartTick = 0;
    std::int64_t loopEndTick = 0;
    int latencyTrimSamples = 0;
    int peakBucketFrames = defaultPeakBucketFrames;
    bool midiFallback = false;
};

struct AudioTakeResult {
    bool success = false;
    bool emptyTake = false;
    bool aborted = false;
    std::string error;
    AudioTakeSetup setup;
    std::int64_t startTick = 0;
    std::int64_t lengthTicks = 0;
    std::int64_t lengthSamples = 0;
    std::int64_t framesCaptured = 0;
    std::uint64_t droppedFrames = 0;
    bool glitch = false;
    float peakLevel = 0.0f;
    std::vector<WaveformPeak> peaks;
};

class AudioTakeWriter final {
public:
    AudioTakeWriter(AudioTakeSetup setup, AudioCaptureRing* captureRing);
    ~AudioTakeWriter();

    AudioTakeWriter(const AudioTakeWriter&) = delete;
    AudioTakeWriter& operator=(const AudioTakeWriter&) = delete;

    bool start(std::string& error);
    void requestStop() noexcept;
    void requestAbort() noexcept;
    void join();

    bool isFinished() const noexcept { return finished.load(std::memory_order_acquire); }
    const AudioTakeSetup& getSetup() const noexcept { return setup; }
    const AudioTakeResult& getResult() const noexcept { return result; }

    std::int64_t capturedFrames() const noexcept {
        return capturedFramesValue.load(std::memory_order_relaxed);
    }

    std::int64_t writtenFrames() const noexcept {
        return writtenFramesValue.load(std::memory_order_relaxed);
    }

    std::int64_t currentStartTick() const noexcept {
        return currentStartTickValue.load(std::memory_order_relaxed);
    }

    float levelPeak() const noexcept { return levelValue.load(std::memory_order_relaxed); }

    std::uint64_t droppedFrames() const noexcept {
        return droppedFramesValue.load(std::memory_order_relaxed);
    }

    bool glitch() const noexcept { return glitchValue.load(std::memory_order_relaxed); }

private:
    void run() noexcept;
    void publishProgress(std::int64_t captured, std::int64_t written, float level);
    void fail(const std::string& message);

    AudioTakeSetup setup;
    AudioCaptureRing* ring = nullptr;
    std::thread worker;
    AudioTakeResult result;
    std::atomic<bool> stopRequested{false};
    std::atomic<bool> abortRequested{false};
    std::atomic<bool> finished{false};
    std::atomic<std::int64_t> capturedFramesValue{0};
    std::atomic<std::int64_t> writtenFramesValue{0};
    std::atomic<std::int64_t> currentStartTickValue{0};
    std::atomic<float> levelValue{0.0f};
    std::atomic<std::uint64_t> droppedFramesValue{0};
    std::atomic<bool> glitchValue{false};
};

}  // namespace ihub::recording
