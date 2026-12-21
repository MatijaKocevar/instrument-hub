#pragma once

#include "ArrangementTypes.h"

#include <cstdint>
#include <string>

namespace ihub::arrangement {

void splitMidiContent(const MidiClip& source, std::int64_t leftLength, MidiClip& left,
                      MidiClip& right);

bool splitAudioContent(const AudioClip& source, std::int64_t leftLength, AudioClip& left,
                       AudioClip& right, std::string& error);

}  // namespace ihub::arrangement
