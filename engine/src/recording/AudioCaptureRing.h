#pragma once

#include <array>
#include <atomic>
#include <cstddef>
#include <cstdint>
#include <memory>

namespace ihub::recording {

struct AudioCaptureFrame {
    float left = 0.0f;
    float right = 0.0f;
    std::int64_t transportSample = 0;
};

inline constexpr int maximumAudioCaptureSlots = 64;
inline constexpr std::size_t audioCaptureRingFrames = 131072;

class AudioCaptureRing final {
public:
    void allocate(int channels, std::size_t capacityFrames);
    void release() noexcept;
    void reset() noexcept;

    bool isAllocated() const noexcept { return frames != nullptr; }
    int getChannels() const noexcept { return captureChannels; }
    std::size_t capacity() const noexcept { return capacityFrames; }

    void writeBlock(const float* const* source, int sourceChannels, int numFrames, int startOffset,
                    std::int64_t anchorStart) noexcept;

    std::size_t read(AudioCaptureFrame* destination, std::size_t maxFrames) noexcept;

    std::uint64_t droppedFrames() const noexcept { return dropped.load(std::memory_order_relaxed); }

    std::uint64_t writtenFrames() const noexcept {
        return writePosition.load(std::memory_order_relaxed);
    }

private:
    void writeContiguous(const float* left, const float* right, int count, int offset,
                         std::int64_t anchorStart) noexcept;

    std::unique_ptr<AudioCaptureFrame[]> frames;
    std::size_t capacityFrames = 0;
    std::size_t mask = 0;
    int captureChannels = 0;
    std::atomic<std::uint64_t> writePosition{0};
    std::atomic<std::uint64_t> readPosition{0};
    std::atomic<std::uint64_t> dropped{0};
};

class AudioCaptureBank final {
public:
    bool prepareSlot(int slot, int channels, std::size_t capacityFrames);
    void releaseSlot(int slot) noexcept;
    void releaseAll() noexcept;
    void resetSlot(int slot) noexcept;

    bool isPrepared(int slot) const noexcept;
    AudioCaptureRing* ring(int slot) noexcept;
    const AudioCaptureRing* ring(int slot) const noexcept;

    void write(int slot, const float* const* source, int sourceChannels, int numFrames,
               int startOffset, std::int64_t anchorStart) noexcept;

    std::uint64_t droppedFrames(int slot) const noexcept;

private:
    static bool validSlot(int slot) noexcept {
        return slot >= 0 && slot < maximumAudioCaptureSlots;
    }

    std::array<std::unique_ptr<AudioCaptureRing>, maximumAudioCaptureSlots> rings;
};

}  // namespace ihub::recording
