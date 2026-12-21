#pragma once

#include "recording/RecordingTypes.h"

#include <functional>
#include <string>

namespace Api {

using RecordingState = ihub::recording::Status;
using RecordingProvider = std::function<RecordingState()>;

using RecordingActionHandler = std::function<bool(std::string& error, int& status)>;

}  // namespace Api
