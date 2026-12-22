#pragma once

#include <juce_core/juce_core.h>

#include <string>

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

bool resolveProjectMappingYaml(const ihub::project::SetFile& set, std::string& mappingYaml,
                               juce::String& error);

}  // namespace ihub::app
