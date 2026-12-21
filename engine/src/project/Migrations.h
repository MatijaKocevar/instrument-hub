#pragma once

#include <juce_core/juce_core.h>

#include <vector>

namespace ihub::project {

inline constexpr int oldestSupportedSetSchemaVersion = 1;

inline constexpr int currentSetSchemaVersion = 7;

inline constexpr const char* defaultSlotColour = "#5a6478";

using MigrationFunction = bool (*)(juce::var& root, juce::String& error);

struct MigrationStep {
    int fromVersion = 0;
    int toVersion = 0;
    MigrationFunction apply = nullptr;

    const char* description = nullptr;
};

const std::vector<MigrationStep>& migrationSteps();

const MigrationStep* findMigrationStep(int fromVersion) noexcept;

int migrationStepCount(int fromVersion, int toVersion) noexcept;

bool migrateV5ToV6(juce::var& root, juce::String& error);

bool migrateV6ToV7(juce::var& root, juce::String& error);

bool migrateManifest(juce::var& root, juce::String& error);

}  // namespace ihub::project
