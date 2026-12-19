#pragma once

#include "ArrangementTypes.h"

#include <juce_core/juce_core.h>

#include <string>

namespace ihub::arrangement {

juce::var arrangementSettingsToVar(const ArrangementSettings& settings);

juce::var trackArrangementToVar(const TrackArrangement& track);

juce::var arrangementDataToVar(const ArrangementData& data);

bool parseArrangementData(const juce::var& value, const std::string& context,
                          ArrangementData& destination, std::string& error);

}  // namespace ihub::arrangement
