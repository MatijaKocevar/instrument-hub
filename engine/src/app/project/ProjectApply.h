#pragma once

#include "project/SetFile.h"

#include <string>
#include <vector>

namespace ihub {
class Session;
struct SessionConfig;
}  // namespace ihub

namespace ihub::app {

std::vector<std::string> projectTrackIds(const SessionConfig& config);

bool validateProjectArrangement(const project::SetFile& set, const SessionConfig& config,
                                std::string& error);

bool applyProjectState(ihub::Session& session, const project::SetFile& set, std::string& error);

}  // namespace ihub::app
