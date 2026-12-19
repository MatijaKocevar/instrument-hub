#pragma once

#include "MidiRouting.h"
#include "PatchState.h"

#include <cstdint>
#include <string>
#include <vector>

namespace Api {

inline constexpr int trackVolumeMinimumStep = 0;
inline constexpr int trackVolumeMaximumStep = 4;
inline constexpr int trackVolumeDefaultStep = 3;
inline constexpr double trackVolumeMinimumGain = 0.0;
inline constexpr double trackVolumeMaximumGain = 1.4125375446227544;

struct TrackHotFxState {
    int index = 0;
    std::string id;
    std::string name;
    bool bypassed = false;
};

struct TrackMidiActivityState {
    std::uint64_t count = 0;
    std::int64_t lastActivityMs = 0;
};

struct TrackState {
    int index = 0;
    std::string id;
    std::string name;
    int slot = -1;
    bool selected = false;

    PatchInstrumentState instrument;

    int volumeStep = trackVolumeDefaultStep;
    double volumeDb = 0.0;
    double gain = 1.0;

    ihub::MidiInputRoute midiInput;
    TrackMidiActivityState midiActivity;

    std::vector<TrackHotFxState> hotFx;
};

struct TrackConfig {
    std::string id;
    std::string name;
    int slot = -1;
    std::vector<std::string> hotFx;
    double gain = 1.0;
    ihub::MidiInputRoute midiInput;
};

double trackGainForStep(int step) noexcept;
double trackDbForGain(double gain) noexcept;
int trackVolumeStepForGain(double gain) noexcept;

}  // namespace Api
