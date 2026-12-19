#pragma once

#include "ArrangementTypes.h"

#include <juce_core/juce_core.h>

#include <string>

namespace ihub::arrangement {

juce::var midiNoteToVar(const MidiNote& note);

juce::var sustainEventToVar(const SustainEvent& event);

juce::var clipToVar(const Clip& clip);

bool parseMidiNoteVar(const juce::var& value, const std::string& context, MidiNote& destination,
                      std::string& error, bool generateMissingId, bool rejectUnknownFields);

bool parseSustainEventVar(const juce::var& value, const std::string& context,
                          SustainEvent& destination, std::string& error, bool rejectUnknownFields);

bool parseClipVar(const juce::var& value, const std::string& context, Clip& destination,
                  std::string& error, bool generateMissingIds, bool rejectUnknownFields);

}  // namespace ihub::arrangement
