#include "ArrangementValidation.h"

#include <algorithm>
#include <cmath>
#include <set>

namespace ihub::arrangement {

namespace {

bool isAllowedIdCharacter(char character, bool allowDot) noexcept {
    const auto isAlpha =
        (character >= 'a' && character <= 'z') || (character >= 'A' && character <= 'Z');
    const auto isDigit = character >= '0' && character <= '9';
    return isAlpha || isDigit || character == '-' || character == '_' ||
           (allowDot && character == '.');
}

bool validateIdCharacters(std::string_view id, bool allowDot) noexcept {
    if (id.empty() || id.size() > maxIdLength) return false;

    for (const auto character : id)
        if (!isAllowedIdCharacter(character, allowDot)) return false;

    return true;
}

bool isFiniteInRange(double value, double minimum, double maximum) noexcept {
    return std::isfinite(value) && value >= minimum && value <= maximum;
}

}  // namespace

bool isSafeId(std::string_view id) noexcept { return validateIdCharacters(id, false); }

bool isValidTrackId(std::string_view id) noexcept {
    if (id.empty() || id.size() > maxIdLength) return false;

    for (const auto character : id) {
        if (character == '\0' || character == '\n' || character == '\r' || character == '/')
            return false;
    }

    return true;
}

bool isValidAssetId(std::string_view id) noexcept {
    if (id == "." || id == "..") return false;

    return validateIdCharacters(id, true);
}

bool isHexColour(std::string_view colour) noexcept {
    if (colour.size() != 7 || colour.front() != '#') return false;

    for (std::size_t index = 1; index < colour.size(); ++index) {
        const auto character = colour[index];
        const auto isDigit = character >= '0' && character <= '9';
        const auto isLower = character >= 'a' && character <= 'f';
        const auto isUpper = character >= 'A' && character <= 'F';

        if (!isDigit && !isLower && !isUpper) return false;
    }

    return true;
}

bool validateArrangementData(const ArrangementData& data,
                             const std::vector<std::string>* validTrackIds, std::string& error) {
    if (!isFiniteInRange(static_cast<double>(data.settings.snapTicks), 1.0,
                         static_cast<double>(maxSnapTicks))) {
        error =
            "arrangement.settings.snapTicks must be between 1 and " + std::to_string(maxSnapTicks);
        return false;
    }

    if (!isFiniteInRange(data.settings.recordingLatencyCompensationMs, 0.0, 1000.0)) {
        error = "arrangement.settings.recordingLatencyCompensationMs must be between 0 and 1000";
        return false;
    }

    if (static_cast<int>(data.tracks.size()) > maxTrackCount) {
        error = "arrangement has more than " + std::to_string(maxTrackCount) + " tracks";
        return false;
    }

    std::set<std::string> trackIds;

    for (const auto& track : data.tracks) {
        if (!isValidTrackId(track.id)) {
            error = "arrangement track id is invalid: \"" + track.id + "\"";
            return false;
        }

        if (!trackIds.insert(track.id).second) {
            error = "duplicate arrangement track id: " + track.id;
            return false;
        }
    }

    if (validTrackIds != nullptr) {
        std::set<std::string> expected(validTrackIds->begin(), validTrackIds->end());

        if (trackIds != expected) {
            error = "arrangement tracks do not match the session track ids";
            return false;
        }
    }

    if (static_cast<int>(data.clips.size()) > maxClips) {
        error = "arrangement can hold at most " + std::to_string(maxClips) + " clips";
        return false;
    }

    std::set<std::string> clipIds;

    for (const auto& clip : data.clips) {
        std::string clipError;

        if (!validateClip(clip, clipError)) {
            error = clipError;
            return false;
        }

        if (!clipIds.insert(clipId(clip)).second) {
            error = "duplicate clip id: " + clipId(clip);
            return false;
        }

        if (trackIds.find(clipTrackId(clip)) == trackIds.end()) {
            error = "clip " + clipId(clip) + " references unknown track: " + clipTrackId(clip);
            return false;
        }

        if (validTrackIds != nullptr && std::find(validTrackIds->begin(), validTrackIds->end(),
                                                  clipTrackId(clip)) == validTrackIds->end()) {
            error = "clip " + clipId(clip) + " references unknown track: " + clipTrackId(clip);
            return false;
        }
    }

    error.clear();
    return true;
}

}  // namespace ihub::arrangement
