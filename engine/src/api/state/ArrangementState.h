#pragma once

#include "recording/AudioAssetTypes.h"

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
    bool monitored = true;
    std::string recordMode = "midi";
    bool overdub = true;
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

struct ArrangementState {
    bool active = false;
    bool ready = false;
    std::string playbackState = "inactive";
    std::string playbackError;
    std::uint64_t revision = 1;
    bool canUndo = false;
    bool canRedo = false;
    int clipCount = 0;
    std::vector<ArrangementTrackState> tracks;
    std::vector<ihub::recording::AudioAssetSummary> audioAssets;
};

using ArrangementStateProvider = std::function<ArrangementState()>;

}  // namespace Api
