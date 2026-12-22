#pragma once

#include "dsp/Gate.h"

#include <map>
#include <string>

namespace AudioEngine {

bool applyGateParameters(ihub::dsp::Gate& gate, const std::map<std::string, float>& parameters,
                         std::string& error);

std::map<std::string, float> readGateParameters(const ihub::dsp::Gate& gate);

}  // namespace AudioEngine
