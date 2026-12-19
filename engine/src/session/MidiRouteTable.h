#pragma once

#include "MidiRouting.h"

#include <array>
#include <atomic>
#include <cstdint>
#include <mutex>
#include <string_view>

namespace ihub::session {

struct MidiActivity {
    std::uint64_t count = 0;
    std::int64_t lastActivityMs = 0;
};

class MidiRouteTable final {
public:
    static constexpr int maximumSlots = 64;

    MidiRouteTable();

    void configure(int slot, std::string_view source, int channel) noexcept;

    bool routeForSlot(int slot, MidiInputRoute& destination) const;

    bool matches(int slot, std::string_view eventSource, int eventChannel) const noexcept;

    void noteActivity(int slot) noexcept;

    MidiActivity activity(int slot) const noexcept;

    void resetActivity() noexcept;

private:
    struct Cell {
        std::atomic<std::uint32_t> sequence{0};
        std::array<char, midiSourceIdCapacity> source{};
        std::uint8_t channel = 0;
    };

    static bool validSlot(int slot) noexcept { return slot >= 0 && slot < maximumSlots; }

    std::array<Cell, maximumSlots> cells;
    std::array<std::atomic<std::uint64_t>, maximumSlots> activityCounts{};
    std::array<std::atomic<std::int64_t>, maximumSlots> activityTimes{};

    mutable std::mutex writerMutex;
};

}  // namespace ihub::session
