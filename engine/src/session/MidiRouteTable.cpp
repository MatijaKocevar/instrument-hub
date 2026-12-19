#include "session/MidiRouteTable.h"

#include <algorithm>
#include <chrono>
#include <cstring>
#include <utility>

namespace ihub::session {

namespace {
std::int64_t currentEpochMs() noexcept {
    const auto now = std::chrono::system_clock::now().time_since_epoch();
    return std::chrono::duration_cast<std::chrono::milliseconds>(now).count();
}
}  // namespace

MidiRouteTable::MidiRouteTable() {
    for (int slot = 0; slot < maximumSlots; ++slot) {
        configure(slot, allMidiInputSource, 0);
        activityCounts[static_cast<std::size_t>(slot)].store(0, std::memory_order_relaxed);
        activityTimes[static_cast<std::size_t>(slot)].store(0, std::memory_order_relaxed);
    }
}

void MidiRouteTable::configure(int slot, std::string_view source, int channel) noexcept {
    if (!validSlot(slot)) return;

    std::array<char, midiSourceIdCapacity> copy{};
    const auto length = std::min(source.size(), maxMidiSourceIdLength);

    for (std::size_t index = 0; index < length; ++index) copy[index] = source[index];

    const std::lock_guard<std::mutex> lock(writerMutex);
    auto& cell = cells[static_cast<std::size_t>(slot)];
    const auto sequence = cell.sequence.load(std::memory_order_relaxed);
    cell.sequence.store(sequence + 1, std::memory_order_release);
    cell.source = copy;
    cell.channel = static_cast<std::uint8_t>(std::clamp(channel, 0, maxMidiRouteChannel));
    cell.sequence.store(sequence + 2, std::memory_order_release);
}

bool MidiRouteTable::routeForSlot(int slot, MidiInputRoute& destination) const {
    if (!validSlot(slot)) return false;

    const auto& cell = cells[static_cast<std::size_t>(slot)];

    for (;;) {
        const auto before = cell.sequence.load(std::memory_order_acquire);

        if ((before & 1u) != 0) continue;

        MidiInputRoute route;
        const auto length = strnlen(cell.source.data(), cell.source.size());
        route.source.assign(cell.source.data(), length);
        route.channel = cell.channel;

        if (cell.sequence.load(std::memory_order_acquire) == before) {
            destination = std::move(route);
            return true;
        }
    }
}

bool MidiRouteTable::matches(int slot, std::string_view eventSource,
                             int eventChannel) const noexcept {
    if (!validSlot(slot)) return false;

    const auto& cell = cells[static_cast<std::size_t>(slot)];

    for (;;) {
        const auto before = cell.sequence.load(std::memory_order_acquire);

        if ((before & 1u) != 0) continue;

        const auto length = strnlen(cell.source.data(), cell.source.size());
        const bool matches =
            midiChannelMatches(cell.channel, eventChannel) &&
            midiSourceMatches(std::string_view(cell.source.data(), length), eventSource);

        if (cell.sequence.load(std::memory_order_acquire) == before) return matches;
    }
}

void MidiRouteTable::noteActivity(int slot) noexcept {
    if (!validSlot(slot)) return;

    const auto index = static_cast<std::size_t>(slot);
    activityCounts[index].fetch_add(1, std::memory_order_relaxed);
    activityTimes[index].store(currentEpochMs(), std::memory_order_relaxed);
}

MidiActivity MidiRouteTable::activity(int slot) const noexcept {
    if (!validSlot(slot)) return {};

    MidiActivity result;
    const auto index = static_cast<std::size_t>(slot);
    result.count = activityCounts[index].load(std::memory_order_relaxed);
    result.lastActivityMs = activityTimes[index].load(std::memory_order_relaxed);
    return result;
}

void MidiRouteTable::resetActivity() noexcept {
    for (int slot = 0; slot < maximumSlots; ++slot) {
        const auto index = static_cast<std::size_t>(slot);
        activityCounts[index].store(0, std::memory_order_relaxed);
        activityTimes[index].store(0, std::memory_order_relaxed);
    }
}

}  // namespace ihub::session
