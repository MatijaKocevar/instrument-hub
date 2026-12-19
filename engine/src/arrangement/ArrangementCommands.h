#pragma once

#include "ArrangementModel.h"

#include <juce_core/juce_core.h>

#include <string>

namespace ihub::arrangement {

bool applyArrangementCommand(ArrangementModel& model, const std::string& operation,
                             const std::string& targetId, const juce::var& body,
                             ArrangementSnapshot& out, std::string& error, int& status);

}  // namespace ihub::arrangement
