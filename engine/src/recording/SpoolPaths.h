#pragma once

#include <juce_core/juce_core.h>

#include <string>

namespace ihub::recording {

juce::File spoolDirectoryForProject(const juce::File& projectFile);

juce::File spoolDirectoryForProjectPath(const std::string& projectPath);

}  // namespace ihub::recording
