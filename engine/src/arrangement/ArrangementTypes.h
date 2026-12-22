#pragma once

#include <cstddef>
#include <cstdint>
#include <optional>
#include <string>
#include <string_view>
#include <variant>
#include <vector>

namespace ihub::arrangement {

inline constexpr int ppqTicksPerQuarterNote = 960;
inline constexpr std::int64_t maxTimelineTicks = 1'000'000'000'000'000;
inline constexpr int maxClips = 1024;
inline constexpr int maxNotesPerClip = 65536;
inline constexpr int maxSustainEventsPerClip = 16384;
inline constexpr int maxTrackCount = 64;
inline constexpr std::size_t maxNameLength = 120;
inline constexpr std::size_t maxIdLength = 128;
inline constexpr std::int64_t defaultSnapTicks = 240;
inline constexpr std::int64_t maxSnapTicks = 15360;
inline constexpr int maxUndoSteps = 100;
inline constexpr double minRecordedSampleRate = 1000.0;
inline constexpr double maxRecordedSampleRate = 768000.0;
inline constexpr double minRecordedBpm = 20.0;
inline constexpr double maxRecordedBpm = 300.0;
inline constexpr double minGainDb = -60.0;
inline constexpr double maxGainDb = 24.0;
inline constexpr int maxPitch = 127;
inline constexpr int maxVelocity = 127;
inline constexpr int minVelocity = 1;
inline constexpr int maxChannel = 16;
inline constexpr int maxSustainValue = 127;

inline constexpr const char* defaultClipColour = "#5a6478";

struct MidiNote {
    std::string id;
    std::int64_t startTick = 0;
    std::int64_t durationTicks = 1;
    int pitch = 60;
    int velocity = 100;
    int channel = 1;

    bool operator==(const MidiNote&) const = default;
};

struct SustainEvent {
    std::int64_t tick = 0;
    int value = 0;

    bool operator==(const SustainEvent&) const = default;
};

struct MidiClip {
    std::string id;
    std::string trackId;
    std::int64_t startTick = 0;
    std::int64_t lengthTicks = 1;
    std::optional<std::int64_t> loopLengthTicks;
    std::string name;
    std::string colour = defaultClipColour;
    bool muted = false;
    std::vector<MidiNote> notes;
    std::vector<SustainEvent> sustain;

    bool operator==(const MidiClip&) const = default;
};

struct AudioClip {
    std::string id;
    std::string trackId;
    std::int64_t startTick = 0;
    std::int64_t lengthTicks = 1;
    std::string assetId;
    std::int64_t sourceOffsetSamples = 0;
    std::int64_t lengthSamples = 1;
    double recordedSampleRate = 48000.0;
    double recordedBpm = 120.0;
    double gainDb = 0.0;
    std::int64_t fadeInTicks = 0;
    std::int64_t fadeOutTicks = 0;
    std::string name;
    std::string colour = defaultClipColour;
    bool muted = false;

    bool operator==(const AudioClip&) const = default;
};

using Clip = std::variant<MidiClip, AudioClip>;

enum class RecordMode { midi, audio };

inline const char* toString(RecordMode mode) noexcept {
    return mode == RecordMode::audio ? "audio" : "midi";
}

inline bool recordModeFromString(std::string_view text, RecordMode& mode) noexcept {
    if (text == "midi") {
        mode = RecordMode::midi;
        return true;
    }

    if (text == "audio") {
        mode = RecordMode::audio;
        return true;
    }

    return false;
}

struct TrackArrangement {
    std::string id;
    bool armed = false;
    bool monitored = true;
    RecordMode recordMode = RecordMode::midi;
    bool overdub = true;

    bool operator==(const TrackArrangement&) const = default;
};

struct ArrangementSettings {
    std::int64_t snapTicks = defaultSnapTicks;
    double recordingLatencyCompensationMs = 0.0;

    bool operator==(const ArrangementSettings&) const = default;
};

struct ArrangementData {
    ArrangementSettings settings;
    std::vector<TrackArrangement> tracks;
    std::vector<Clip> clips;

    bool operator==(const ArrangementData&) const = default;
};

struct ArrangementSnapshot {
    std::uint64_t revision = 1;
    ArrangementData data;
    bool canUndo = false;
    bool canRedo = false;
};

inline bool isMidiClip(const Clip& clip) noexcept { return std::holds_alternative<MidiClip>(clip); }

inline bool isAudioClip(const Clip& clip) noexcept {
    return std::holds_alternative<AudioClip>(clip);
}

inline const std::string& clipId(const Clip& clip) noexcept {
    return std::visit([](const auto& value) -> const std::string& { return value.id; }, clip);
}

inline const std::string& clipTrackId(const Clip& clip) noexcept {
    return std::visit([](const auto& value) -> const std::string& { return value.trackId; }, clip);
}

}  // namespace ihub::arrangement
