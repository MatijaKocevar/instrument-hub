#pragma once

#include <cstdint>
#include <functional>
#include <optional>
#include <string>
#include <vector>

namespace Api {

struct MidiNetworkLatencyState {
    double roundTripMs = 0.0;
    double p95Ms = 0.0;
    double oneWayMs = 0.0;
    double browserMs = 0.0;
    double browserP95Ms = 0.0;
    std::uint64_t samples = 0;
    std::int64_t ageMs = 0;
};

struct MidiLatencyMeasurementState {
    std::string state;
    std::int64_t remainingMs = 0;
    std::uint64_t samples = 0;
    double roundTripMs = 0.0;
    double p95Ms = 0.0;
    double maxMs = 0.0;
    double oneWayMs = 0.0;
    double browserMs = 0.0;
    double browserP95Ms = 0.0;
    double browserMaxMs = 0.0;
};

struct MidiInputState {
    static constexpr int gridPadCount = 64;

    std::string id;
    std::string name;
    std::string role = "keyboard";

    std::string port;

    bool enabled = false;
    bool open = false;
    bool handshake = false;
    bool leds = false;

    int noteBase = -1;
    int learnedNotes = 0;
    bool learnActive = false;

    std::uint64_t events = 0;
    std::string lastEvent;
    std::string error;

    std::optional<MidiNetworkLatencyState> networkLatency;
    std::optional<MidiLatencyMeasurementState> latencyMeasurement;
};

struct MidiRoutingSourceState {
    std::string id;
    std::string name;
    std::string kind = "input";
    bool available = true;
};

struct MidiStateSnapshot {
    std::vector<MidiInputState> inputs;
    std::vector<MidiRoutingSourceState> routingSources;
    std::string error;
};

struct MidiInputPatch {
    std::string id;

    bool hasEnabled = false;
    bool enabled = false;

    bool hasRole = false;
    std::string role;

    bool hasNoteBase = false;
    int noteBase = -1;

    bool hasLearn = false;
    bool learn = false;
};

using MidiStateProvider = std::function<MidiStateSnapshot()>;

using MidiInputHandler = std::function<bool(const MidiInputPatch& patch, std::string& error)>;

using MidiLatencyHandler =
    std::function<bool(const std::string& inputId, int seconds, std::string& error)>;

}  // namespace Api
