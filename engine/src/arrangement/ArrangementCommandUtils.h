#pragma once

#include <juce_core/juce_core.h>

#include <cstdint>
#include <initializer_list>
#include <string>

namespace ihub::arrangement {

bool readRevision(const juce::var& body, std::int64_t& revision, std::string& error);

const juce::var* objectProperty(const juce::var& object, const char* key);

bool rejectUnknownFields(const juce::var& object, std::initializer_list<const char*> allowed,
                         const std::string& context, std::string& error);

}  // namespace ihub::arrangement
