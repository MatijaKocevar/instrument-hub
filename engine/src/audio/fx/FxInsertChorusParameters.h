#pragma once

#include "dsp/Chorus.h"

#include <map>
#include <string>

namespace AudioEngine {

bool applyChorusParameters(ihub::dsp::Chorus& chorus,
                           const std::map<std::string, float>& parameters, std::string& error);

std::map<std::string, float> readChorusParameters(const ihub::dsp::Chorus& chorus);

}  // namespace AudioEngine
