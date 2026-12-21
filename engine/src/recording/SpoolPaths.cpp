#include "SpoolPaths.h"

namespace ihub::recording {

juce::File spoolDirectoryForProject(const juce::File& projectFile) {
    if (projectFile == juce::File() || projectFile.getFullPathName().isEmpty())
        return juce::File::getSpecialLocation(juce::File::userApplicationDataDirectory)
            .getChildFile("Instrument Hub")
            .getChildFile("spool");

    return projectFile.getParentDirectory().getChildFile(projectFile.getFileNameWithoutExtension() +
                                                         ".spool");
}

juce::File spoolDirectoryForProjectPath(const std::string& projectPath) {
    if (projectPath.empty()) return spoolDirectoryForProject({});

    return spoolDirectoryForProject(juce::File(juce::String(projectPath)));
}

}  // namespace ihub::recording
