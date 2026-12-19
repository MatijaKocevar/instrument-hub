#pragma once

#include <juce_core/juce_core.h>

#include <cstdint>
#include <string>

namespace ihub::arrangement {

bool readRevision(const juce::var& body, std::int64_t& revision, std::string& error);

const juce::var* objectProperty(const juce::var& object, const char* key);

}  // namespace ihub::arrangement
