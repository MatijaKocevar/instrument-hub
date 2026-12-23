#pragma once

#include "AudioAssetTypes.h"
#include "arrangement/ArrangementTypes.h"

#include <array>
#include <cstdint>
#include <string>
#include <vector>

namespace ihub::recording {

inline constexpr int maximumCaptureSlots = 64;
inline constexpr std::size_t captureQueueCapacity = 2048;
inline constexpr double maxConfiguredLatencyMs = 1000.0;

struct CaptureEvent {
    std::int64_t tick = 0;
    std::array<std::uint8_t, 3> data{};
    std::uint8_t size = 0;
};

struct LatencyCompensation {
    std::string rule = "device-output+slot-chain+configured";
    int automaticSamples = 0;
    double configuredMs = 0.0;
    int configuredSamples = 0;
    int totalSamples = 0;
    double totalMs = 0.0;
};

struct TrackStatus {
    std::string trackId;
    int slot = -1;
    std::string state = "idle";
    bool armed = false;
    std::string recordMode = "midi";
    bool overdub = true;
    std::int64_t recordStartTick = 0;
    std::int64_t clipStartTick = 0;
    std::int64_t clipLengthTicks = 0;
    std::int64_t liveLengthTicks = 0;
    std::uint64_t noteCount = 0;
    std::uint64_t sustainCount = 0;
    bool overflow = false;
    std::uint64_t droppedEvents = 0;
    arrangement::MidiClip preview;
    std::int64_t audioFramesCaptured = 0;
    std::int64_t audioFramesWritten = 0;
    std::int64_t audioLengthSamples = 0;
    float audioLevel = 0.0f;
    std::uint64_t audioDroppedFrames = 0;
    bool audioGlitch = false;
    std::string assetId;
};

struct LiveNote {
    std::string id;
    std::int64_t startTick = 0;
    std::int64_t durationTicks = 1;
    int pitch = 60;
    int velocity = 100;
    int channel = 1;
};

struct LiveTrack {
    std::string trackId;
    int slot = -1;
    bool overdub = true;
    std::int64_t clipStartTick = 0;
    std::int64_t clipLengthTicks = 1;
    std::int64_t liveLengthTicks = 0;
    std::int64_t loopLengthTicks = 0;
    std::vector<LiveNote> notes;
};

struct LivePreview {
    std::string state = "idle";
    bool active = false;
    bool recording = false;
    bool countingIn = false;
    bool finalizing = false;
    bool loopEnabled = false;
    std::int64_t startTick = 0;
    std::int64_t currentTick = 0;
    std::int64_t lengthTicks = 0;
    std::int64_t loopStartTick = 0;
    std::int64_t loopEndTick = 0;
    std::vector<LiveTrack> tracks;
};

struct Status {
    std::string state = "idle";
    std::string error;
    bool active = false;
    bool recording = false;
    bool countingIn = false;
    bool finalizing = false;
    bool glitch = false;
    std::uint64_t droppedAudioFrames = 0;
    std::int64_t startTick = 0;
    std::int64_t currentTick = 0;
    std::int64_t lengthTicks = 0;
    bool loopEnabled = false;
    std::int64_t loopStartTick = 0;
    std::int64_t loopEndTick = 0;
    int countInBarsRemaining = 0;
    int countInBeatsRemaining = 0;
    bool overflow = false;
    LatencyCompensation latency;
    std::vector<std::string> armedTrackIds;
    std::vector<TrackStatus> tracks;
    std::vector<arrangement::Clip> finalizedClips;
    std::vector<AudioAssetSummary> finalizedAssets;
    std::uint64_t finalizedRevision = 0;
    std::string spoolDirectory;
    std::string spoolJournalPath;
    int recoverableTakes = 0;
};

}  // namespace ihub::recording
