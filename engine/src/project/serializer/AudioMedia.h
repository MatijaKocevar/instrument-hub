#pragma once

#include "project/Serializer.h"
#include "project/SetFile.h"

#include <juce_core/juce_core.h>

namespace ihub::project::serializer {

bool addAudioMediaEntries(juce::ZipFile::Builder& builder, const SetFile& set, juce::String& error);

bool extractAudioMediaEntries(juce::ZipFile& zip, const juce::File& projectFile, SetFile& set,
                              juce::String& error);

}  // namespace ihub::project::serializer
