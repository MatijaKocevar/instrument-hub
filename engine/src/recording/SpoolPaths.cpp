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

std::string normalizedProjectPath(const std::string& projectPath) {
    if (projectPath.empty()) return {};

    return juce::File(juce::String(projectPath)).getFullPathName().toStdString();
}

bool spoolTakeMatchesProject(const std::string& takeProjectPath, const std::string& projectPath) {
    if (projectPath.empty()) return false;

    if (takeProjectPath.empty()) return true;

    return normalizedProjectPath(takeProjectPath) == normalizedProjectPath(projectPath);
}

bool isDirectChildOf(const juce::File& file, const juce::File& directory) {
    if (file == juce::File() || directory == juce::File()) return false;

    if (file.getFullPathName().isEmpty() || directory.getFullPathName().isEmpty()) return false;

    return file.getParentDirectory().getFullPathName() == directory.getFullPathName();
}

}  // namespace ihub::recording
