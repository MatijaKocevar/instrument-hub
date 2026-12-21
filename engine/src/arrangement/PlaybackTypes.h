#pragma once

#include "media/AudioPcmBuffer.h"

#include <cstdint>
#include <memory>
#include <string>
#include <vector>

namespace ihub::arrangement {

enum class PlaybackEventKind : std::uint8_t { sustain = 0, noteOff = 1, noteOn = 2 };

struct PlaybackEvent {
    std::int64_t tick = 0;
    std::uint32_t tag = 0;
    PlaybackEventKind kind = PlaybackEventKind::sustain;
    std::uint8_t channel = 1;
    std::uint8_t pitch = 0;
    std::uint8_t value = 0;
};

struct PlaybackNoteSpan {
    std::int64_t startTick = 0;
    std::int64_t endTick = 0;
    std::uint32_t tag = 0;
    std::uint8_t channel = 1;
    std::uint8_t pitch = 0;
    std::uint8_t velocity = 0;
};

struct PlaybackClip {
    std::int64_t startTick = 0;
    std::int64_t lengthTicks = 0;
    std::int64_t patternLengthTicks = 0;
    bool looping = false;
    std::uint16_t sustainChannels = 0;
    std::vector<PlaybackEvent> events;
    std::vector<PlaybackNoteSpan> notes;
};

struct PlaybackAudioClip {
    std::int64_t startTick = 0;
    std::int64_t lengthTicks = 0;
    std::int64_t sourceOffsetSamples = 0;
    std::int64_t lengthSamples = 0;
    double recordedSampleRate = 48000.0;
    double recordedBpm = 120.0;
    float linearGain = 1.0f;
    double fadeInTicks = 0.0;
    double fadeOutTicks = 0.0;
    std::shared_ptr<const ihub::media::AudioPcmBuffer> pcm;
};

struct PlaybackAudioAsset {
    std::string id;
    std::shared_ptr<const ihub::media::AudioPcmBuffer> pcm;
};

struct PlaybackTrack {
    std::uint64_t contentHash = 0;
    std::vector<PlaybackClip> clips;
    std::vector<PlaybackAudioClip> audioClips;
};

struct PlaybackSnapshot {
    std::uint64_t version = 0;
    std::vector<PlaybackTrack> tracks;
};

}  // namespace ihub::arrangement
