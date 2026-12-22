#pragma once

#include <juce_core/juce_core.h>

#include <string>

namespace ihub::recording {

juce::File spoolDirectoryForProject(const juce::File& projectFile);

juce::File spoolDirectoryForProjectPath(const std::string& projectPath);

std::string normalizedProjectPath(const std::string& projectPath);

bool spoolTakeMatchesProject(const std::string& takeProjectPath, const std::string& projectPath);

bool isDirectChildOf(const juce::File& file, const juce::File& directory);

}  // namespace ihub::recording
