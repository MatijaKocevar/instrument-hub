#pragma once

#include "ArrangementModel.h"

#include <juce_core/juce_core.h>

#include <cstdint>
#include <string>

namespace ihub::arrangement {

bool applyNoteCommand(ArrangementModel& model, const std::string& operation,
                      const std::string& clipId, const std::string& noteId,
                      std::int64_t revision, const juce::var& body, ArrangementSnapshot& out,
                      std::string& error, int& status,
                      const ArrangementDataValidator& validator);

bool replaceClipNotes(ArrangementData& data, const std::string& clipId, const juce::var& body,
                      std::string& error, int& status);

bool addClipNote(ArrangementData& data, const std::string& clipId, const juce::var& body,
                 std::string& error, int& status);

bool updateClipNote(ArrangementData& data, const std::string& clipId, const std::string& noteId,
                    const juce::var& body, std::string& error, int& status);

bool deleteClipNote(ArrangementData& data, const std::string& clipId, const std::string& noteId,
                    const juce::var& body, std::string& error, int& status);

bool quantizeClipNotes(ArrangementData& data, const std::string& clipId, const juce::var& body,
                       std::string& error, int& status);

}  // namespace ihub::arrangement
