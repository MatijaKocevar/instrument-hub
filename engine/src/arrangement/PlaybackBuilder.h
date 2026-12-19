#pragma once

#include "PlaybackTypes.h"

#include "ArrangementTypes.h"

#include <memory>
#include <string>
#include <vector>

namespace ihub::arrangement {

struct PlaybackTrackBinding {
    std::string id;
    int slot = -1;
};

std::unique_ptr<PlaybackSnapshot> buildPlaybackSnapshot(
    const ArrangementData& data, const std::vector<PlaybackTrackBinding>& bindings, int slotCount);

namespace detail {

void appendPlaybackClip(PlaybackTrack& track, const MidiClip& clip, std::uint32_t& nextTag);

void hashMidiClip(std::uint64_t& hash, const MidiClip& clip) noexcept;

}  // namespace detail

}  // namespace ihub::arrangement
