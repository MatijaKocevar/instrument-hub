#include "MidiBridge.h"

#include <algorithm>
#include <cstdint>

namespace ihub::session {

MidiBridge::MidiBridge() { initializeCells(); }

void MidiBridge::initializeCells() noexcept {
    for (std::size_t index = 0; index < cells.size(); ++index)
        cells[index].sequence.store(index, std::memory_order_relaxed);

    enqueuePosition.store(0, std::memory_order_relaxed);
    dequeuePosition.store(0, std::memory_order_relaxed);
}

void MidiBridge::prepare() {
    blockMidi.clear();
    blockMidi.ensureSize(static_cast<std::size_t>(queueCapacity) * 16u + 64u);
    initializeCells();
}

void MidiBridge::reset() noexcept {
    initializeCells();
    blockMidi.clear();
}

bool MidiBridge::push(const juce::MidiMessage& message) noexcept {
    return push(allMidiInputSource, message);
}

bool MidiBridge::push(std::string_view sourceId, const juce::MidiMessage& message) noexcept {
    const auto size = message.getRawDataSize();

    if (size <= 0 || size > 3 || message.isSysEx()) return false;

    TaggedEvent incoming;
    incoming.size = static_cast<std::uint8_t>(size);

    const auto* raw = message.getRawData();

    for (int index = 0; index < size; ++index)
        incoming.data[static_cast<std::size_t>(index)] = raw[index];

    if (sourceId.empty()) sourceId = allMidiInputSource;

    const auto sourceLength = std::min(sourceId.size(), maxMidiSourceIdLength);

    for (std::size_t index = 0; index < sourceLength; ++index)
        incoming.source[index] = sourceId[index];

    auto position = enqueuePosition.load(std::memory_order_relaxed);

    for (;;) {
        auto& cell = cells[position % cells.size()];
        const auto sequence = cell.sequence.load(std::memory_order_acquire);
        const auto difference =
            static_cast<std::intptr_t>(sequence) - static_cast<std::intptr_t>(position);

        if (difference == 0) {
            if (enqueuePosition.compare_exchange_weak(position, position + 1,
                                                      std::memory_order_relaxed)) {
                cell.event = incoming;
                cell.sequence.store(position + 1, std::memory_order_release);
                return true;
            }
        } else if (difference < 0) {
            return false;
        } else {
            position = enqueuePosition.load(std::memory_order_relaxed);
        }
    }
}

void MidiBridge::drainTagged(std::vector<TaggedEvent>& destination,
                             juce::MidiBuffer* legacyDestination) noexcept {
    destination.clear();

    auto position = dequeuePosition.load(std::memory_order_relaxed);

    for (;;) {
        auto& cell = cells[position % cells.size()];
        const auto sequence = cell.sequence.load(std::memory_order_acquire);
        const auto difference =
            static_cast<std::intptr_t>(sequence) - static_cast<std::intptr_t>(position + 1);

        if (difference != 0) break;

        if (destination.size() < destination.capacity()) {
            destination.push_back(cell.event);

            if (legacyDestination != nullptr && cell.event.size > 0)
                legacyDestination->addEvent(cell.event.data.data(),
                                            static_cast<int>(cell.event.size), 0);
        }

        cell.sequence.store(position + cells.size(), std::memory_order_release);
        ++position;
    }

    dequeuePosition.store(position, std::memory_order_relaxed);
}

int MidiBridge::getQueuedCount() const noexcept {
    const auto enqueued = enqueuePosition.load(std::memory_order_relaxed);
    const auto dequeued = dequeuePosition.load(std::memory_order_relaxed);
    return static_cast<int>(enqueued >= dequeued ? enqueued - dequeued : 0);
}

}  // namespace ihub::session
