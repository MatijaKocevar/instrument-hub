#pragma once

#include <juce_core/juce_core.h>

#include <string>

namespace ihub::recording {

juce::File mediaDirectoryForProject(const juce::File& projectFile);

juce::File mediaDirectoryForProjectPath(const std::string& projectPath);

std::string mediaEntryForAsset(const std::string& assetId);

std::string mediaEntryPathForAsset(const std::string& assetId);

juce::File mediaFileForAsset(const juce::File& projectFile, const std::string& assetId);

}  // namespace ihub::recording
