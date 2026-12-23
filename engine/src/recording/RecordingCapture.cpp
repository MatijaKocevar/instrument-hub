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

void CaptureBank::beginLiveBlock() noexcept {
    ++liveBlockCounter;

    if (liveBlockCounter == 0) ++liveBlockCounter;
}

void CaptureBank::observeLiveEvent(int slot, const std::uint8_t* data, int size) noexcept {
    if (!validSlot(slot) || data == nullptr || size != 3) return;

    auto& state = liveStates[static_cast<std::size_t>(slot)];
    const auto status = static_cast<std::uint8_t>(data[0] & 0xF0u);
    const auto data1 = static_cast<std::uint8_t>(data[1] & 0x7Fu);
    const auto data2 = static_cast<std::uint8_t>(data[2] & 0x7Fu);
    const auto channel = static_cast<std::uint8_t>(data[0] & 0x0Fu);

    if (status == 0x90 && data2 > 0) {
        HeldNote* target = nullptr;

        for (auto& note : state.notes) {
            if (note.active && note.channel == channel && note.pitch == data1) {
                target = &note;
                break;
            }
        }

        if (target == nullptr) {
            for (auto& note : state.notes) {
                if (!note.active) {
                    target = &note;
                    break;
                }
            }
        }

        if (target == nullptr) {
            target = &state.notes.front();

            for (auto& note : state.notes)
                if (note.startBlock < target->startBlock) target = &note;
        }

        target->active = true;
        target->channel = channel;
        target->pitch = data1;
        target->velocity = data2;
        target->startBlock = liveBlockCounter;
        return;
    }

    if (status == 0x80 || (status == 0x90 && data2 == 0)) {
        for (auto& note : state.notes) {
            if (note.active && note.channel == channel && note.pitch == data1) note.active = false;
        }

        return;
    }

    if (status == 0xB0) {
        if (data1 == 64) {
            state.sustainDown[channel] = data2 >= 64;
            state.sustainValue[channel] = data2;
            state.sustainBlock[channel] = liveBlockCounter;
            return;
        }

        if (data1 == 120 || data1 == 123) {
            for (auto& note : state.notes)
                if (note.channel == channel) note.active = false;

            state.sustainDown[channel] = false;
            state.sustainValue[channel] = 0;
            state.sustainBlock[channel] = liveBlockCounter;
        }
    }
}

void CaptureBank::setCaptureOriginTick(std::int64_t tick) noexcept {
    captureOrigin.store(tick, std::memory_order_release);
}

std::int64_t CaptureBank::captureOriginTick() const noexcept {
    return captureOrigin.load(std::memory_order_acquire);
}

void CaptureBank::captureHeldNotes(int slot, std::int64_t tick, bool skipCurrentBlock) noexcept {
    if (!validSlot(slot)) return;

    auto& state = liveStates[static_cast<std::size_t>(slot)];
    auto& ring = rings[static_cast<std::size_t>(slot)];

    const auto push = [&ring, tick](std::uint8_t status, std::uint8_t data1,
                                    std::uint8_t data2) noexcept {
        CaptureEvent event;
        event.tick = tick;
        event.size = 3;
        event.data = {status, data1, data2};
        (void)ring.tryPush(event);
    };

    for (const auto& note : state.notes) {
        if (!note.active) continue;
        if (skipCurrentBlock && note.startBlock == liveBlockCounter) continue;

        push(static_cast<std::uint8_t>(0x90u | note.channel), note.pitch, note.velocity);
    }

    for (std::size_t channel = 0; channel < state.sustainDown.size(); ++channel) {
        if (!state.sustainDown[channel]) continue;
        if (skipCurrentBlock && state.sustainBlock[channel] == liveBlockCounter) continue;

        push(static_cast<std::uint8_t>(0xB0u | channel), 64, state.sustainValue[channel]);
    }
}

}  // namespace ihub::recording
