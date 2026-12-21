#pragma once

#include "project/SetFile.h"

#include <juce_core/juce_core.h>

#include <vector>

namespace ihub::project::serializer {

juce::var audioAssetsToVar(const std::vector<ihub::recording::AudioAssetRecord>& assets);

bool parseAudioAssets(const juce::var& root, SetFile& set, juce::String& error);

}  // namespace ihub::project::serializer
