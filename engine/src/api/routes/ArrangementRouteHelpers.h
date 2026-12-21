#pragma once

#include "api/Routes.h"

#include <juce_core/juce_core.h>

#include <string>

namespace Api::Routes {

bool parseArrangementRevisionRequest(const httplib::Request& request, juce::var& body,
                                     std::string& error);

void mutateArrangement(const RouteContext& context, const std::string& operation,
                       const std::string& targetId, const std::string& secondaryId,
                       const juce::var& body, httplib::Response& response);

}  // namespace Api::Routes
