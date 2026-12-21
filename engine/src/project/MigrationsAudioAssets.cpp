#include "Migrations.h"

namespace ihub::project {

bool migrateV6ToV7(juce::var& root, juce::String& error) {
    auto* set = root.getDynamicObject();

    if (set == nullptr) {
        error = "set.json is not a JSON object";
        return false;
    }

    if (!set->hasProperty("audioAssets")) set->setProperty("audioAssets", juce::Array<juce::var>());

    return true;
}

}  // namespace ihub::project
