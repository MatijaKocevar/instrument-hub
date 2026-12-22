#pragma once

#include "recording/AudioAssetTypes.h"
#include "recording/RecordingTypes.h"
#include "recording/SpoolTypes.h"

#include <functional>
#include <string>
#include <vector>

namespace Api {

using RecordingState = ihub::recording::Status;
using RecordingProvider = std::function<RecordingState()>;

using RecordingActionHandler = std::function<bool(std::string& error, int& status)>;

using RecordingAssetSummaryProvider =
    std::function<std::vector<ihub::recording::AudioAssetSummary>()>;
using RecordingAssetProvider = std::function<bool(
    const std::string& assetId, ihub::recording::AudioAsset& out, std::string& error)>;
using RecordingSpoolProvider = std::function<ihub::recording::SpoolState()>;
using RecordingSpoolReloadHandler =
    std::function<bool(ihub::recording::SpoolState& out, std::string& error)>;
using RecordingSpoolTakeHandler =
    std::function<bool(const std::string& takeId, std::string& error, int& status)>;

}  // namespace Api
