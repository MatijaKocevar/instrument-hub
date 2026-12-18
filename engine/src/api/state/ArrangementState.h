#pragma once

#include <functional>
#include <string>
#include <vector>

namespace Api {

struct ArrangementTrackState {
    int index = 0;
    std::string id;
    std::string name;
    int slot = -1;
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
    std::vector<ArrangementTrackState> tracks;
};

using ArrangementStateProvider = std::function<ArrangementState()>;

}  // namespace Api
