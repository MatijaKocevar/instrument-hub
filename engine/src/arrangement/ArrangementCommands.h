#pragma once

#include "ArrangementModel.h"

#include <juce_core/juce_core.h>

#include <string>

namespace ihub::arrangement {

bool applyArrangementCommand(ArrangementModel& model, const std::string& operation,
                             const std::string& targetId, const std::string& secondaryId,
                             const juce::var& body, ArrangementSnapshot& out, std::string& error,
                             int& status, const ArrangementDataValidator& validator = {});

}  // namespace ihub::arrangement
