#pragma once

#include "api/Routes.h"

#include <juce_core/juce_core.h>

#include <string>

namespace Api::Routes {

juce::var fxChainToVar(const FxChainState& chain);

bool parseFxInsert(const juce::var& value, FxInsertRequest& insert, std::string& error);

bool parseFxUpdate(const juce::var& value, FxUpdateRequest& update, std::string& error);

}  // namespace Api::Routes
