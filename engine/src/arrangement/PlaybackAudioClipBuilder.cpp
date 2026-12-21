#include "PlaybackBuilder.h"

#include <algorithm>
#include <cmath>

namespace ihub::arrangement::detail {

void appendPlaybackAudioClip(PlaybackTrack& track, const AudioClip& clip,
                             const PlaybackAudioAsset* asset) {
    if (asset == nullptr || asset->pcm == nullptr) return;
    if (clip.lengthTicks <= 0 || clip.lengthSamples <= 0) return;
    if (clip.recordedSampleRate <= 0.0 || clip.recordedBpm <= 0.0) return;

    PlaybackAudioClip prepared;
    prepared.startTick = clip.startTick;
    prepared.lengthTicks = clip.lengthTicks;
    prepared.sourceOffsetSamples = clip.sourceOffsetSamples;
    prepared.lengthSamples = clip.lengthSamples;
    prepared.recordedSampleRate = clip.recordedSampleRate;
    prepared.recordedBpm = clip.recordedBpm;
    prepared.linearGain = static_cast<float>(std::pow(10.0, clip.gainDb / 20.0));
    prepared.fadeInTicks = static_cast<double>(std::max<std::int64_t>(0, clip.fadeInTicks));
    prepared.fadeOutTicks = static_cast<double>(std::max<std::int64_t>(0, clip.fadeOutTicks));
    prepared.pcm = asset->pcm;
    track.audioClips.push_back(std::move(prepared));
}

}  // namespace ihub::arrangement::detail
