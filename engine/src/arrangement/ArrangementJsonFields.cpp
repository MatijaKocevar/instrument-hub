#include "ArrangementJsonFields.h"

#include <cmath>

namespace ihub::arrangement {

namespace {
bool isJsonNumber(const juce::var& value) noexcept {
    return value.isInt() || value.isInt64() || value.isDouble();
}
}  // namespace

juce::var makeJsonObject() { return juce::var(new juce::DynamicObject()); }

bool parseJsonString(const juce::var& value, const std::string& name, std::string& destination,
                     std::string& error) {
    if (!value.isString()) {
        error = name + " must be a string";
        return false;
    }

    destination = value.toString().toStdString();
    return true;
}

bool parseJsonBool(const juce::var& value, const std::string& name, bool& destination,
                   std::string& error) {
    if (!value.isBool()) {
        error = name + " must be a boolean";
        return false;
    }

    destination = static_cast<bool>(value);
    return true;
}

bool parseJsonInt(const juce::var& value, const std::string& name, int minimum, int maximum,
                  int& destination, std::string& error) {
    std::int64_t parsed = 0;

    if (!parseJsonInt64(value, name, minimum, maximum, parsed, error)) return false;

    destination = static_cast<int>(parsed);
    return true;
}

bool parseJsonInt64(const juce::var& value, const std::string& name, std::int64_t minimum,
                    std::int64_t maximum, std::int64_t& destination, std::string& error) {
    if (!isJsonNumber(value)) {
        error = name + " must be an integer";
        return false;
    }

    const auto number = static_cast<double>(value);

    if (!std::isfinite(number) || number < static_cast<double>(minimum) ||
        number > static_cast<double>(maximum) || std::abs(number - std::floor(number)) > 1.0e-9) {
        error = name + " must be an integer between " + std::to_string(minimum) + " and " +
                std::to_string(maximum);
        return false;
    }

    destination = static_cast<std::int64_t>(number);
    return true;
}

bool parseJsonFiniteNumber(const juce::var& value, const std::string& name, double& destination,
                           std::string& error) {
    if (!isJsonNumber(value)) {
        error = name + " must be a number";
        return false;
    }

    const auto number = static_cast<double>(value);

    if (!std::isfinite(number)) {
        error = name + " must be finite";
        return false;
    }

    destination = number;
    return true;
}

}  // namespace ihub::arrangement
