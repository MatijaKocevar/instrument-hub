#pragma once

#include "ArrangementTypes.h"

#include <string>
#include <string_view>
#include <vector>

namespace ihub::arrangement {

bool isSafeId(std::string_view id) noexcept;

bool isValidTrackId(std::string_view id) noexcept;

bool isValidAssetId(std::string_view id) noexcept;

bool isHexColour(std::string_view colour) noexcept;

bool validateClip(const Clip& clip, std::string& error);

bool validateArrangementData(const ArrangementData& data,
                             const std::vector<std::string>* validTrackIds, std::string& error);

}  // namespace ihub::arrangement
