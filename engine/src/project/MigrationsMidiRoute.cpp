#include "Migrations.h"

#include <string>

namespace ihub::project {

namespace {
juce::var defaultMidiInput() {
    auto route = juce::var(new juce::DynamicObject());
    route.getDynamicObject()->setProperty("source", juce::String("all"));
    route.getDynamicObject()->setProperty("channel", 0);
    return route;
}
}  // namespace

bool migrateV5ToV6(juce::var& root, juce::String& error) {
    auto* set = root.getDynamicObject();

    if (set == nullptr) {
        error = "set.json is not a JSON object";
        return false;
    }

    auto* slots = set->getProperties().getVarPointer("slots");

    if (slots == nullptr || !slots->isArray()) return true;

    auto* array = slots->getArray();

    for (int index = 0; index < array->size(); ++index) {
        auto& value = array->getReference(index);

        if (!value.isObject()) continue;

        auto* slot = value.getDynamicObject();

        if (!slot->hasProperty("midiInput")) slot->setProperty("midiInput", defaultMidiInput());
    }

    return true;
}

}  // namespace ihub::project
