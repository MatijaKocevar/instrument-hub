#pragma once

#include "RecordingTypes.h"

#include <array>
#include <atomic>
#include <cstdint>

namespace ihub::recording {

class CaptureRing final {
public:
    CaptureRing() noexcept;

    bool tryPush(const CaptureEvent& event) noexcept;

    bool pop(CaptureEvent& event) noexcept;

    void reset() noexcept;

    std::uint64_t droppedCount() const noexcept;

private:
    struct Cell {
        std::atomic<std::size_t> sequence{0};
        CaptureEvent event;
    };

    std::array<Cell, captureQueueCapacity> cells;
    std::atomic<std::size_t> enqueuePosition{0};
    std::atomic<std::size_t> dequeuePosition{0};
    std::atomic<std::uint64_t> dropped{0};
};

class CaptureBank final {
public:
    CaptureBank() = default;

    bool push(int slot, const CaptureEvent& event) noexcept;

    bool pop(int slot, CaptureEvent& event) noexcept;

    void resetAll() noexcept;

    void resetSlot(int slot) noexcept;

    std::uint64_t droppedCount(int slot) const noexcept;

private:
    static bool validSlot(int slot) noexcept {
        return slot >= 0 && slot < maximumCaptureSlots;
    }

    std::array<CaptureRing, maximumCaptureSlots> rings;
};

}  // namespace ihub::recording
