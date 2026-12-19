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
    bool sounding = false;
    std::uint64_t debugNoteOns = 0;
    float gain = 0.0f;
    std::string error;
    std::vector<std::string> activeClipIds;
};

struct ArrangementStatus {
    bool active = false;
    bool ready = false;
    std::string playbackState = "inactive";
    std::string playbackError;
    std::vector<ArrangementTrackStatus> tracks;
};

}  // namespace ihub
