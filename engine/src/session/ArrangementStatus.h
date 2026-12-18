#pragma once

#include <string>
#include <vector>

namespace ihub {

struct ArrangementTrackStatus {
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

struct ArrangementStatus {
    bool active = false;
    bool ready = false;
    std::vector<ArrangementTrackStatus> tracks;
};

}  // namespace ihub
