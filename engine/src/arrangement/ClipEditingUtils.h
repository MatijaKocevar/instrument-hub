#pragma once

#include "ArrangementTypes.h"

#include <string>
#include <vector>

namespace ihub::arrangement {

Clip* findClipById(ArrangementData& data, const std::string& clipId);

const Clip* findClipById(const ArrangementData& data, const std::string& clipId);

std::string generateClipId(const ArrangementData& data);

std::string generateNoteId(const std::vector<MidiNote>& existing);

bool validateCrossTrackTarget(const ArrangementData& data, const Clip& clip,
                              const std::string& targetTrackId, const std::string& fieldName,
                              std::string& error);

}  // namespace ihub::arrangement
