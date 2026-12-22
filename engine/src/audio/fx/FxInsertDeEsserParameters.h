#pragma once

#include "dsp/DeEsser.h"

#include <map>
#include <string>

namespace AudioEngine {

bool applyDeEsserParameters(ihub::dsp::DeEsser& deEsser,
                            const std::map<std::string, float>& parameters, std::string& error);

std::map<std::string, float> readDeEsserParameters(const ihub::dsp::DeEsser& deEsser);

}  // namespace AudioEngine
