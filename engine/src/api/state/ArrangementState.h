#pragma once

#include <cstdint>
#include <functional>
#include <string>
#include <vector>

namespace Api {

struct ArrangementTrackState {
    int index = 0;
    std::string id;
    std::string name;
    int slot = -1;
    bool armed = false;
    std::string recordMode = "midi";
    bool overdub = true;
    bool active = false;
    bool ready = false;
    bool warming = false;
    bool processing = false;
    float gain = 0.0f;
    std::string error;
};

struct ArrangementState {
    bool active = false;
    bool ready = false;
    std::uint64_t revision = 1;
    bool canUndo = false;
    bool canRedo = false;
    int clipCount = 0;
    std::vector<ArrangementTrackState> tracks;
};

using ArrangementStateProvider = std::function<ArrangementState()>;

}  // namespace Api
