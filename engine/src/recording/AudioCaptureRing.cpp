#include "AudioCaptureRing.h"

#include <algorithm>
#include <cstdint>

namespace ihub::recording {

void AudioCaptureRing::allocate(int channels, std::size_t capacity) {
    captureChannels = std::clamp(channels, 1, 2);

    std::size_t rounded = 1;
    const std::size_t requested = std::max<std::size_t>(1, capacity);

    while (rounded < requested) rounded <<= 1;

    capacityFrames = rounded;
    mask = rounded - 1;
    frames = std::make_unique<AudioCaptureFrame[]>(capacityFrames);
    reset();
}

void AudioCaptureRing::release() noexcept {
    frames.reset();
    capacityFrames = 0;
    mask = 0;
    captureChannels = 0;
    writePosition.store(0, std::memory_order_relaxed);
    readPosition.store(0, std::memory_order_relaxed);
    dropped.store(0, std::memory_order_relaxed);
}

void AudioCaptureRing::reset() noexcept {
    writePosition.store(0, std::memory_order_relaxed);
    readPosition.store(0, std::memory_order_relaxed);
    dropped.store(0, std::memory_order_relaxed);
}

void AudioCaptureRing::writeBlock(const float* const* source, int sourceChannels, int numFrames,
                                  int startOffset, std::int64_t anchorStart) noexcept {
    if (frames == nullptr || capacityFrames == 0 || captureChannels <= 0 || numFrames <= 0) return;

    const float* left = source != nullptr && sourceChannels > 0 ? source[0] : nullptr;
    const float* right = source != nullptr && sourceChannels > 1 ? source[1] : nullptr;

    if (left == nullptr && right == nullptr) return;

    const std::uint64_t writeAt = writePosition.load(std::memory_order_relaxed);
    const std::uint64_t readAt = readPosition.load(std::memory_order_acquire);
    const std::uint64_t used = writeAt - readAt;
    const std::uint64_t freeFrames = used >= capacityFrames ? 0 : capacityFrames - used;
    const std::size_t writable = std::min<std::size_t>(static_cast<std::size_t>(numFrames),
                                                       static_cast<std::size_t>(freeFrames));

    if (writable < static_cast<std::size_t>(numFrames))
        dropped.fetch_add(static_cast<std::uint64_t>(numFrames) - writable,
                          std::memory_order_relaxed);

    if (writable == 0) return;

    const int count = static_cast<int>(writable);
    writeContiguous(left, right, count, startOffset, anchorStart);
    writePosition.store(writeAt + writable, std::memory_order_release);
}

void AudioCaptureRing::writeContiguous(const float* left, const float* right, int count, int offset,
                                       std::int64_t anchorStart) noexcept {
    std::uint64_t writeAt = writePosition.load(std::memory_order_relaxed);

    for (int index = 0; index < count; ++index) {
        AudioCaptureFrame frame;
        frame.left = left != nullptr ? left[offset + index] : 0.0f;

        if (captureChannels > 1)
            frame.right = right != nullptr ? right[offset + index] : frame.left;
        else
            frame.right = 0.0f;

        frame.transportSample = anchorStart + index;
        frames[static_cast<std::size_t>(writeAt & mask)] = frame;
        ++writeAt;
    }
}

std::size_t AudioCaptureRing::read(AudioCaptureFrame* destination, std::size_t maxFrames) noexcept {
    if (frames == nullptr || destination == nullptr || maxFrames == 0) return 0;

    const std::uint64_t readAt = readPosition.load(std::memory_order_relaxed);
    const std::uint64_t writeAt = writePosition.load(std::memory_order_acquire);

    if (readAt == writeAt) return 0;

    const std::uint64_t available = writeAt - readAt;
    const std::size_t count =
        static_cast<std::size_t>(std::min<std::uint64_t>(available, maxFrames));

    for (std::size_t index = 0; index < count; ++index)
        destination[index] = frames[static_cast<std::size_t>((readAt + index) & mask)];

    readPosition.store(readAt + count, std::memory_order_release);
    return count;
}

bool AudioCaptureBank::prepareSlot(int slot, int channels, std::size_t capacityFrames) {
    if (!validSlot(slot)) return false;

    auto ring = std::make_unique<AudioCaptureRing>();
    ring->allocate(channels, capacityFrames);
    rings[static_cast<std::size_t>(slot)] = std::move(ring);
    return true;
}

void AudioCaptureBank::releaseSlot(int slot) noexcept {
    if (!validSlot(slot)) return;

    rings[static_cast<std::size_t>(slot)].reset();
}

void AudioCaptureBank::releaseAll() noexcept {
    for (auto& ring : rings) ring.reset();
}

void AudioCaptureBank::resetSlot(int slot) noexcept {
    if (!validSlot(slot) || rings[static_cast<std::size_t>(slot)] == nullptr) return;

    rings[static_cast<std::size_t>(slot)]->reset();
}

bool AudioCaptureBank::isPrepared(int slot) const noexcept {
    return validSlot(slot) && rings[static_cast<std::size_t>(slot)] != nullptr;
}

AudioCaptureRing* AudioCaptureBank::ring(int slot) noexcept {
    if (!validSlot(slot)) return nullptr;
    return rings[static_cast<std::size_t>(slot)].get();
}

const AudioCaptureRing* AudioCaptureBank::ring(int slot) const noexcept {
    if (!validSlot(slot)) return nullptr;
    return rings[static_cast<std::size_t>(slot)].get();
}

void AudioCaptureBank::write(int slot, const float* const* source, int sourceChannels,
                             int numFrames, int startOffset, std::int64_t anchorStart) noexcept {
    if (!validSlot(slot)) return;

    auto* target = rings[static_cast<std::size_t>(slot)].get();

    if (target != nullptr)
        target->writeBlock(source, sourceChannels, numFrames, startOffset, anchorStart);
}

std::uint64_t AudioCaptureBank::droppedFrames(int slot) const noexcept {
    if (!validSlot(slot)) return 0;

    const auto* ringPtr = rings[static_cast<std::size_t>(slot)].get();
    return ringPtr != nullptr ? ringPtr->droppedFrames() : 0;
}

}  // namespace ihub::recording
