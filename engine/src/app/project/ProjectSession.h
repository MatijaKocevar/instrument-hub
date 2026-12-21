#pragma once

#include <juce_core/juce_core.h>

namespace ihub {
struct SessionConfig;
}

namespace ihub::project {
struct SetFile;
}

namespace ihub::app {

bool loadProjectSession(const juce::File& projectFile, ihub::SessionConfig& config,
                        juce::String& error);

bool loadProjectSessionFromSet(const ihub::project::SetFile& set, ihub::SessionConfig& config,
                               juce::String& error);

}  // namespace ihub::app
