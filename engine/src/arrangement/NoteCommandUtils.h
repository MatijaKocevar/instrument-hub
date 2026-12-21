#pragma once

#include "ArrangementModel.h"

#include <juce_core/juce_core.h>

#include <cstdint>
#include <string>
#include <vector>

namespace ihub::arrangement {

MidiClip* findMidiClipForCommand(ArrangementData& data, const std::string& clipId,
                                 std::string& error, int& status);

bool parseNoteObject(const juce::var& value, const std::string& context, MidiNote& note,
                     std::string& error);

void ensureUniqueGeneratedNoteId(MidiNote& note, const std::vector<MidiNote>& existing,
                                 bool generated);

}  // namespace ihub::arrangement
