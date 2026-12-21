#pragma once

#include "SpoolTypes.h"

#include <juce_core/juce_core.h>

#include <string>
#include <vector>

namespace ihub::recording {

inline constexpr int spoolJournalVersion = 1;

struct SpoolJournal {
    int version = spoolJournalVersion;
    std::string projectPath;
    std::vector<SpoolTake> takes;
};

juce::File spoolJournalFile(const juce::File& directory);

bool loadSpoolJournal(const juce::File& directory, SpoolJournal& journal, bool& exists,
                      std::string& error);

bool saveSpoolJournal(const juce::File& directory, const SpoolJournal& journal, std::string& error);

SpoolTake* findSpoolTake(SpoolJournal& journal, const std::string& takeId);
const SpoolTake* findSpoolTake(const SpoolJournal& journal, const std::string& takeId);

void upsertSpoolTake(SpoolJournal& journal, const SpoolTake& take);

SpoolState buildSpoolState(const juce::File& directory, const std::string& projectPath,
                           const SpoolJournal& journal, bool exists,
                           const std::vector<std::string>& activeTakeIds);

}  // namespace ihub::recording
