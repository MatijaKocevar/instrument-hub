#pragma once

#include "MidiRouting.h"

#include <juce_audio_basics/juce_audio_basics.h>

#include <array>
#include <atomic>
#include <cstdint>
#include <string_view>
#include <vector>

namespace ihub::session {

class MidiBridge {
public:
    static constexpr int queueCapacity = 1024;

    struct TaggedEvent {
        std::array<std::uint8_t, 3> data{};
        std::uint8_t size = 0;
        std::array<char, midiSourceIdCapacity> source{};
    };

    MidiBridge();

    void prepare();

    void reset() noexcept;

    bool push(const juce::MidiMessage& message) noexcept;

    bool push(std::string_view sourceId, const juce::MidiMessage& message) noexcept;

    void drainTagged(std::vector<TaggedEvent>& destination,
                     juce::MidiBuffer* legacyDestination = nullptr) noexcept;

    int getQueuedCount() const noexcept;

    juce::MidiBuffer& block() noexcept { return blockMidi; }

private:
    struct Cell {
        std::atomic<std::size_t> sequence{0};
        TaggedEvent event;
    };

    void initializeCells() noexcept;

    std::array<Cell, queueCapacity> cells;
    std::atomic<std::size_t> enqueuePosition{0};
    std::atomic<std::size_t> dequeuePosition{0};
    juce::MidiBuffer blockMidi;
};

}  // namespace ihub::session
