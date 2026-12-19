#pragma once

#include "project/SetFile.h"

#include <juce_core/juce_core.h>

namespace ihub::project::serializer {

juce::var transportToVar(const TransportConfig& transport);

bool parseTransport(const juce::var& value, const juce::String& context, TransportConfig& transport,
                    juce::String& error);

}  // namespace ihub::project::serializer
