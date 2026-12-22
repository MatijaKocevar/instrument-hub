#include "Session.h"

#include "recording/MediaPaths.h"
#include "recording/SpoolPaths.h"

#include <set>
#include <string>
#include <vector>

namespace ihub {

namespace {

std::string assetIdForMediaFile(const juce::String& name) {
    const auto text = name.toStdString();
    const std::string suffix = ".peaks.json";

    if (text.size() > suffix.size() &&
        text.compare(text.size() - suffix.size(), suffix.size(), suffix) == 0)
        return text.substr(0, text.size() - suffix.size());

    const std::string tmpSuffix = ".wav.tmp";

    if (text.size() > tmpSuffix.size() &&
        text.compare(text.size() - tmpSuffix.size(), tmpSuffix.size(), tmpSuffix) == 0)
        return text.substr(0, text.size() - tmpSuffix.size());

    if (text.size() > 4 && text.compare(text.size() - 4, 4, ".wav") == 0)
        return text.substr(0, text.size() - 4);

    return {};
}

}  // namespace

void Session::cleanupUnusedAudioAssets(const std::string& projectFilePath) {
    if (projectFilePath.empty()) return;

    const auto referenced = arrangementModel.referencedAudioAssetIds();
    const std::set<std::string> protectedIds(referenced.begin(), referenced.end());
    const auto mediaDirectory = recording::mediaDirectoryForProjectPath(projectFilePath);
    bool changed = false;

    if (mediaDirectory.isDirectory()) {
        for (const auto& file : mediaDirectory.findChildFiles(juce::File::findFiles, false, "*")) {
            const auto assetId = assetIdForMediaFile(file.getFileName());

            if (assetId.empty() || assetId.rfind("asset-", 0) != 0 ||
                protectedIds.find(assetId) != protectedIds.end())
                continue;

            if (file.deleteFile()) changed = true;
        }
    }

    const auto assets = audioAssets.listAll();

    for (const auto& asset : assets) {
        if (protectedIds.find(asset.summary.id) != protectedIds.end()) continue;

        const juce::File wav{juce::String(asset.summary.wavPath)};

        if (recording::isDirectChildOf(wav, mediaDirectory) && wav.existsAsFile()) wav.deleteFile();

        const juce::File peaks{juce::String(asset.summary.peaksPath)};

        if (recording::isDirectChildOf(peaks, mediaDirectory) && peaks.existsAsFile())
            peaks.deleteFile();

        if (audioAssets.remove(asset.summary.id)) changed = true;
    }

    if (changed) refreshArrangementPlayback();
}

}  // namespace ihub
