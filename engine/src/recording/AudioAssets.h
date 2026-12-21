#pragma once

#include "AudioAssetTypes.h"

#include <mutex>
#include <string>
#include <vector>

namespace ihub::recording {

class AudioAssetStore final {
public:
    void clear();

    void add(AudioAsset asset);

    bool find(const std::string& assetId, AudioAsset& out) const;

    std::vector<AudioAssetSummary> listSummaries() const;

    std::vector<AudioAsset> listAll() const;

private:
    mutable std::mutex mutex;
    std::vector<AudioAsset> assets;
};

}  // namespace ihub::recording
