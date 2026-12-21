#include "AudioAssets.h"

#include <algorithm>
#include <utility>

namespace ihub::recording {

void AudioAssetStore::clear() {
    const std::lock_guard<std::mutex> lock(mutex);
    assets.clear();
}

void AudioAssetStore::add(AudioAsset asset) {
    const std::lock_guard<std::mutex> lock(mutex);
    const auto found = std::find_if(assets.begin(), assets.end(), [&asset](const AudioAsset& item) {
        return item.summary.id == asset.summary.id;
    });

    if (found != assets.end()) {
        *found = std::move(asset);
        return;
    }

    assets.push_back(std::move(asset));
}

bool AudioAssetStore::find(const std::string& assetId, AudioAsset& out) const {
    const std::lock_guard<std::mutex> lock(mutex);
    const auto found =
        std::find_if(assets.begin(), assets.end(),
                     [&assetId](const AudioAsset& item) { return item.summary.id == assetId; });

    if (found == assets.end()) return false;

    out = *found;
    return true;
}

std::vector<AudioAssetSummary> AudioAssetStore::listSummaries() const {
    const std::lock_guard<std::mutex> lock(mutex);
    std::vector<AudioAssetSummary> result;
    result.reserve(assets.size());

    for (const auto& asset : assets) result.push_back(asset.toSummary());

    return result;
}

std::vector<AudioAsset> AudioAssetStore::listAll() const {
    const std::lock_guard<std::mutex> lock(mutex);
    return assets;
}

}  // namespace ihub::recording
