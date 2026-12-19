#pragma once

#include <cstddef>
#include <string>
#include <string_view>

namespace ihub {

inline constexpr const char* allMidiInputSource = "all";
inline constexpr const char* virtualLocalMidiInputSource = "virtual:local";

inline constexpr std::size_t midiSourceIdCapacity = 80;
inline constexpr std::size_t maxMidiSourceIdLength = midiSourceIdCapacity - 1;
inline constexpr int maxMidiRouteChannel = 16;

struct MidiInputRoute {
    std::string source = allMidiInputSource;
    int channel = 0;

    bool operator==(const MidiInputRoute&) const = default;
};

inline bool isValidMidiSourceText(std::string_view source) noexcept {
    if (source.empty() || source.size() > maxMidiSourceIdLength) return false;

    for (const char character : source) {
        const auto value = static_cast<unsigned char>(character);

        if (value < 0x20 || value == 0x7f) return false;
    }

    return true;
}

inline bool isValidMidiInputRoute(const MidiInputRoute& route) noexcept {
    return isValidMidiSourceText(route.source) && route.channel >= 0 &&
           route.channel <= maxMidiRouteChannel;
}

inline bool midiSourceMatches(std::string_view routeSource, std::string_view eventSource) noexcept {
    if (routeSource == allMidiInputSource) return true;

    return !eventSource.empty() && routeSource == eventSource;
}

inline bool midiChannelMatches(int routeChannel, int eventChannel) noexcept {
    return routeChannel == 0 || routeChannel == eventChannel;
}

}  // namespace ihub
