#include "api/StateStore.h"

#include <utility>

namespace Api {

void StateStore::setMidiSourceValidator(MidiSourceValidator validator) {
    const std::lock_guard<std::mutex> lock(mutex);
    midiSourceValidator = std::move(validator);
}

void StateStore::setTrackMidiInputHandler(TrackMidiInputHandler handler) {
    const std::lock_guard<std::mutex> lock(mutex);
    trackMidiInputHandler = std::move(handler);
}

void StateStore::setTrackMidiActivityProvider(TrackMidiActivityProvider provider) {
    const std::lock_guard<std::mutex> lock(mutex);
    trackMidiActivityProvider = std::move(provider);
}

bool StateStore::validateTrackMidiInput(const ihub::MidiInputRoute& route,
                                        std::string& error) const {
    if (!ihub::isValidMidiSourceText(route.source)) {
        error = "midiInput.source must be a non-empty string of at most " +
                std::to_string(ihub::maxMidiSourceIdLength) + " characters";
        return false;
    }

    if (route.channel < 0 || route.channel > ihub::maxMidiRouteChannel) {
        error = "midiInput.channel must be between 0 and 16";
        return false;
    }

    if (route.source == ihub::allMidiInputSource ||
        route.source == ihub::virtualLocalMidiInputSource)
        return true;

    MidiSourceValidator validator;

    {
        const std::lock_guard<std::mutex> lock(mutex);
        validator = midiSourceValidator;
    }

    if (validator != nullptr && !validator(route.source)) {
        error = "unknown MIDI input: " + route.source;
        return false;
    }

    return true;
}

bool StateStore::setTrackMidiInput(int index, const ihub::MidiInputRoute& route,
                                   std::string& error) {
    if (!validateTrackMidiInput(route, error)) return false;

    int slot = -1;
    TrackMidiInputHandler handler;

    {
        const std::lock_guard<std::mutex> lock(mutex);

        if (index < 0 || index >= static_cast<int>(tracks.size())) {
            error = "track index is out of range";
            return false;
        }

        auto& track = tracks[static_cast<std::size_t>(index)];

        if (track.slot < 0 || track.slot >= numSlots) {
            error = "track slot is out of range";
            return false;
        }

        if (track.midiInput == route) return true;

        track.midiInput = route;
        slot = track.slot;
        handler = trackMidiInputHandler;
    }

    if (handler != nullptr) handler(slot, route);

    notifyEdited("track", slot);
    notifyChanged("track", index);
    return true;
}

}  // namespace Api
