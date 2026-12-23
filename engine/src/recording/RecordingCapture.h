#pragma once

#include "RecordingTypes.h"

#include <array>
#include <atomic>
#include <cstdint>

namespace ihub::recording {

inline constexpr int maximumHeldNotesPerSlot = 32;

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

    void beginLiveBlock() noexcept;

    void observeLiveEvent(int slot, const std::uint8_t* data, int size) noexcept;

    void captureHeldNotes(int slot, std::int64_t tick, bool skipCurrentBlock) noexcept;

    void setCaptureOriginTick(std::int64_t tick) noexcept;

    std::int64_t captureOriginTick() const noexcept;

private:
    struct HeldNote {
        bool active = false;
        std::uint8_t channel = 0;
        std::uint8_t pitch = 0;
        std::uint8_t velocity = 0;
        std::uint64_t startBlock = 0;
    };

    struct LiveSlotState {
        std::array<HeldNote, maximumHeldNotesPerSlot> notes{};
        std::array<bool, 16> sustainDown{};
        std::array<std::uint8_t, 16> sustainValue{};
        std::array<std::uint64_t, 16> sustainBlock{};
    };

    static bool validSlot(int slot) noexcept {
        return slot >= 0 && slot < maximumCaptureSlots;
    }

    std::array<CaptureRing, maximumCaptureSlots> rings;
    std::array<LiveSlotState, maximumCaptureSlots> liveStates{};
    std::atomic<std::int64_t> captureOrigin{0};
    std::uint64_t liveBlockCounter = 0;
};

}  // namespace ihub::recording
