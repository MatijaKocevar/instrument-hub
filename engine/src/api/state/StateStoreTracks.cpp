#include "api/StateStore.h"

#include <cmath>
#include <utility>

namespace Api {

void StateStore::setTracks(std::vector<TrackConfig> next) {
    {
        const std::lock_guard<std::mutex> lock(mutex);

        for (auto& track : next) {
            track.gain =
                std::isfinite(track.gain)
                    ? juce::jlimit(trackVolumeMinimumGain, trackVolumeMaximumGain, track.gain)
                    : 1.0;

            if (!ihub::isValidMidiInputRoute(track.midiInput))
                track.midiInput = ihub::MidiInputRoute{};
        }

        tracks = std::move(next);
    }

    notifyChanged("track", -1);
}

std::vector<TrackConfig> StateStore::getTracks() const {
    const std::lock_guard<std::mutex> lock(mutex);
    return tracks;
}

bool StateStore::selectTrack(int index, std::string& error) {
    int slot = -1;
    ArmHandler handler;

    {
        const std::lock_guard<std::mutex> lock(mutex);

        if (index < 0 || index >= static_cast<int>(tracks.size())) {
            error = "track index is out of range";
            return false;
        }

        slot = tracks[static_cast<std::size_t>(index)].slot;

        if (slot < 0 || slot >= numSlots) {
            error = "track slot is out of range";
            return false;
        }

        armedSlot = slot;
        handler = armHandler;
    }

    if (handler != nullptr) handler(slot);

    notifyChanged("track", index);
    return true;
}

}  // namespace Api
