#include "ClipSplitHelpers.h"

#include <algorithm>
#include <cmath>

namespace ihub::arrangement {

bool splitAudioContent(const AudioClip& source, std::int64_t leftLength, AudioClip& left,
                       AudioClip& right, std::string& error) {
    const double samplesPerTick =
        source.recordedSampleRate * 60.0 / (source.recordedBpm * 960.0);
    const auto rawCut = static_cast<double>(leftLength) * samplesPerTick;
    const auto cut = static_cast<std::int64_t>(std::llround(rawCut));

    if (cut <= 0 || cut >= source.lengthSamples) {
        error = "splitTick does not leave audio source samples on both sides of the clip";
        return false;
    }

    left.sourceOffsetSamples = source.sourceOffsetSamples;
    left.lengthSamples = cut;
    left.fadeInTicks = std::min(source.fadeInTicks, leftLength);
    left.fadeOutTicks = 0;

    right.sourceOffsetSamples = source.sourceOffsetSamples + cut;
    right.lengthSamples = source.lengthSamples - cut;
    right.fadeInTicks = 0;
    right.fadeOutTicks = std::min(source.fadeOutTicks, right.lengthTicks);
    error.clear();
    return true;
}

}  // namespace ihub::arrangement
