#pragma once

#include "ArrangementModel.h"

#include <juce_core/juce_core.h>

#include <string>

namespace ihub::arrangement {

bool createClip(ArrangementData& data, const juce::var& body, std::string& error, int& status);

bool updateClip(ArrangementData& data, const std::string& clipId, const juce::var& body,
                std::string& error, int& status);

bool deleteClip(ArrangementData& data, const std::string& clipId, const juce::var& body,
                std::string& error, int& status);

bool splitClip(ArrangementData& data, const std::string& clipId, const juce::var& body,
               std::string& error, int& status);

bool duplicateClip(ArrangementData& data, const std::string& clipId, const juce::var& body,
                   std::string& error, int& status);

bool moveClip(ArrangementData& data, const std::string& clipId, const juce::var& body,
              std::string& error, int& status);

bool applyClipCommand(ArrangementModel& model, const std::string& operation,
                      const std::string& clipId, const std::string& secondaryId,
                      const juce::var& body, ArrangementSnapshot& out, std::string& error,
                      int& status, const ArrangementDataValidator& validator = {});

}  // namespace ihub::arrangement
