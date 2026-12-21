#include "MediaPaths.h"

namespace ihub::recording {

juce::File mediaDirectoryForProject(const juce::File& projectFile) {
    if (projectFile == juce::File() || projectFile.getFullPathName().isEmpty())
        return juce::File::getSpecialLocation(juce::File::userApplicationDataDirectory)
            .getChildFile("Instrument Hub")
            .getChildFile("media");

    return projectFile.getParentDirectory().getChildFile(projectFile.getFileNameWithoutExtension() +
                                                         ".media");
}

juce::File mediaDirectoryForProjectPath(const std::string& projectPath) {
    if (projectPath.empty()) return mediaDirectoryForProject({});

    return mediaDirectoryForProject(juce::File(juce::String(projectPath)));
}

std::string mediaEntryForAsset(const std::string& assetId) { return "media/" + assetId + ".wav"; }

std::string mediaEntryPathForAsset(const std::string& assetId) {
    return mediaEntryForAsset(assetId);
}

juce::File mediaFileForAsset(const juce::File& projectFile, const std::string& assetId) {
    return mediaDirectoryForProject(projectFile).getChildFile(juce::String(assetId) + ".wav");
}

}  // namespace ihub::recording
