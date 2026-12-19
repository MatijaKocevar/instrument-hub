#include "ArrangementCommandUtils.h"

#include "ArrangementJsonFields.h"

#include <limits>

namespace ihub::arrangement {

const juce::var* objectProperty(const juce::var& object, const char* key) {
    auto* dynamic = object.getDynamicObject();
    return dynamic == nullptr ? nullptr : dynamic->getProperties().getVarPointer(key);
}

bool readRevision(const juce::var& body, std::int64_t& revision, std::string& error) {
    if (!body.isObject()) {
        error = "request body must be a JSON object";
        return false;
    }

    const auto* property = objectProperty(body, "revision");

    if (property == nullptr) {
        error = "body must contain \"revision\" (the arrangement revision)";
        return false;
    }

    return parseJsonInt64(*property, "revision", 0, std::numeric_limits<std::int64_t>::max(),
                          revision, error);
}

}  // namespace ihub::arrangement
