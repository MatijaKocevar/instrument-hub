#include "RecordingCapture.h"

#include <cstdint>

namespace ihub::recording {

CaptureRing::CaptureRing() noexcept { reset(); }

void CaptureRing::reset() noexcept {
    for (std::size_t index = 0; index < cells.size(); ++index)
        cells[index].sequence.store(index, std::memory_order_relaxed);

    enqueuePosition.store(0, std::memory_order_relaxed);
    dequeuePosition.store(0, std::memory_order_relaxed);
    dropped.store(0, std::memory_order_relaxed);
}

bool CaptureRing::tryPush(const CaptureEvent& event) noexcept {
    auto position = enqueuePosition.load(std::memory_order_relaxed);

    for (;;) {
        auto& cell = cells[position % cells.size()];
        const auto sequence = cell.sequence.load(std::memory_order_acquire);
        const auto difference =
            static_cast<std::intptr_t>(sequence) - static_cast<std::intptr_t>(position);

        if (difference == 0) {
            if (enqueuePosition.compare_exchange_weak(position, position + 1,
                                                      std::memory_order_relaxed)) {
                cell.event = event;
                cell.sequence.store(position + 1, std::memory_order_release);
                return true;
            }
        } else if (difference < 0) {
            dropped.fetch_add(1, std::memory_order_relaxed);
            return false;
        } else {
            position = enqueuePosition.load(std::memory_order_relaxed);
        }
    }
}

bool CaptureRing::pop(CaptureEvent& event) noexcept {
    const auto position = dequeuePosition.load(std::memory_order_relaxed);
    auto& cell = cells[position % cells.size()];
    const auto sequence = cell.sequence.load(std::memory_order_acquire);
    const auto difference =
        static_cast<std::intptr_t>(sequence) - static_cast<std::intptr_t>(position + 1);

    if (difference != 0) return false;

    event = cell.event;
    cell.sequence.store(position + cells.size(), std::memory_order_release);
    dequeuePosition.store(position + 1, std::memory_order_relaxed);
    return true;
}

std::uint64_t CaptureRing::droppedCount() const noexcept {
    return dropped.load(std::memory_order_relaxed);
}

bool CaptureBank::push(int slot, const CaptureEvent& event) noexcept {
    if (!validSlot(slot)) return false;

    return rings[static_cast<std::size_t>(slot)].tryPush(event);
}

bool CaptureBank::pop(int slot, CaptureEvent& event) noexcept {
    if (!validSlot(slot)) return false;

    return rings[static_cast<std::size_t>(slot)].pop(event);
}

void CaptureBank::resetAll() noexcept {
    for (auto& ring : rings) ring.reset();
}

void CaptureBank::resetSlot(int slot) noexcept {
    if (!validSlot(slot)) return;

    rings[static_cast<std::size_t>(slot)].reset();
}

std::uint64_t CaptureBank::droppedCount(int slot) const noexcept {
    if (!validSlot(slot)) return 0;

    return rings[static_cast<std::size_t>(slot)].droppedCount();
}

}  // namespace ihub::recording
