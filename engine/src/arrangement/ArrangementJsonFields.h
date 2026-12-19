#pragma once

#include <juce_core/juce_core.h>

#include <cstdint>
#include <string>

namespace ihub::arrangement {

juce::var makeJsonObject();

bool parseJsonString(const juce::var& value, const std::string& name, std::string& destination,
                     std::string& error);

bool parseJsonBool(const juce::var& value, const std::string& name, bool& destination,
                   std::string& error);

bool parseJsonInt(const juce::var& value, const std::string& name, int minimum, int maximum,
                  int& destination, std::string& error);

bool parseJsonInt64(const juce::var& value, const std::string& name, std::int64_t minimum,
                    std::int64_t maximum, std::int64_t& destination, std::string& error);

bool parseJsonFiniteNumber(const juce::var& value, const std::string& name, double& destination,
                           std::string& error);

}  // namespace ihub::arrangement
