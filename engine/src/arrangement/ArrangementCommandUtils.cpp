#include "ArrangementCommandUtils.h"

#include "ArrangementJsonFields.h"

#include <algorithm>
#include <limits>
#include <string_view>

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

bool rejectUnknownFields(const juce::var& object, std::initializer_list<const char*> allowed,
                         const std::string& context, std::string& error) {
    auto* dynamic = object.getDynamicObject();

    if (dynamic == nullptr) {
        error = context + " must be a JSON object";
        return false;
    }

    const auto& properties = dynamic->getProperties();

    for (int index = 0; index < properties.size(); ++index) {
        const auto name = properties.getName(index).toString().toStdString();
        const auto found = std::any_of(allowed.begin(), allowed.end(), [&name](const char* item) {
            return std::string_view(item) == name;
        });

        if (!found) {
            error = context + ": unknown field \"" + name + "\"";
            return false;
        }
    }

    return true;
}

}  // namespace ihub::arrangement
