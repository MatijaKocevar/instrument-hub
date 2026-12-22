#pragma once

#include "dsp/Limiter.h"

#include <map>
#include <string>

namespace AudioEngine {

bool applyLimiterParameters(ihub::dsp::Limiter& limiter,
                            const std::map<std::string, float>& parameters, std::string& error);

std::map<std::string, float> readLimiterParameters(const ihub::dsp::Limiter& limiter);

}  // namespace AudioEngine
