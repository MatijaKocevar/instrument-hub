#include "api/routes/RouteHelpers.h"

#include <juce_core/juce_core.h>

namespace Api {

juce::var arrangementToVar(const ArrangementState& arrangement) {
    auto root = Routes::makeObject();
    auto* object = root.getDynamicObject();

    object->setProperty("active", arrangement.active);
    object->setProperty("ready", arrangement.ready);

    juce::Array<juce::var> tracks;

    for (const auto& track : arrangement.tracks) {
        auto trackVar = Routes::makeObject();
        auto* trackObject = trackVar.getDynamicObject();

        trackObject->setProperty("index", track.index);
        trackObject->setProperty("id", juce::String(track.id));
        trackObject->setProperty("name", juce::String(track.name));
        trackObject->setProperty("slot", track.slot);
        trackObject->setProperty("active", track.active);
        trackObject->setProperty("ready", track.ready);
        trackObject->setProperty("warming", track.warming);
        trackObject->setProperty("processing", track.processing);
        trackObject->setProperty("gain", static_cast<double>(track.gain));
        trackObject->setProperty("error", juce::String(track.error));
        tracks.add(trackVar);
    }

    object->setProperty("tracks", juce::var(tracks));
    return root;
}

}  // namespace Api
