#include "ClipCommands.h"

#include "ArrangementCommandUtils.h"
#include "ArrangementJsonFields.h"
#include "ClipJson.h"

#include <utility>

namespace ihub::arrangement {

bool createClip(ArrangementData& data, const juce::var& body, std::string& error, int& status) {
    if (!body.isObject()) {
        status = 400;
        error = "request body must be a JSON object";
        return false;
    }

    if (static_cast<int>(data.clips.size()) >= maxClips) {
        status = 400;
        error = "arrangement can hold at most " + std::to_string(maxClips) + " clips";
        return false;
    }

    auto clipObject = makeJsonObject();
    auto* source = body.getDynamicObject();
    auto* target = clipObject.getDynamicObject();

    for (const auto& property : source->getProperties()) {
        const auto name = property.name.toString();

        if (name != "revision") target->setProperty(property.name, property.value);
    }

    Clip clip;

    if (!parseClipVar(clipObject, "clip", clip, error, true, true)) {
        status = 400;
        return false;
    }

    const auto id = clipId(clip);

    for (const auto& existing : data.clips) {
        if (clipId(existing) == id) {
            status = 400;
            error = "clip id already exists: " + id;
            return false;
        }
    }

    data.clips.push_back(std::move(clip));
    error.clear();
    status = 200;
    return true;
}

}  // namespace ihub::arrangement
