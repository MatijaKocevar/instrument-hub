#pragma once

#include "RecordingTypes.h"

#include <array>
#include <cstdint>
#include <string>
#include <vector>

namespace ihub::recording {

struct RecorderSetup {
    std::int64_t startTick = 0;
    bool loopEnabled = false;
    std::int64_t loopStartTick = 0;
    std::int64_t loopEndTick = 0;
};

struct RecorderTrack {
    std::string trackId;
    int slot = -1;
    bool overdub = true;
};

struct TrackPreview {
    std::string trackId;
    int slot = -1;
    bool overdub = true;
    std::uint64_t noteCount = 0;
    std::uint64_t sustainCount = 0;
    bool overflow = false;
    std::uint64_t droppedEvents = 0;
    bool hasContent = false;
    arrangement::MidiClip clip;
};

class Recorder final {
public:
    Recorder() = default;

    Recorder(const Recorder&) = delete;
    Recorder& operator=(const Recorder&) = delete;

    void reset() noexcept;

    void begin(const RecorderSetup& setup, std::vector<RecorderTrack> tracks);

    void consume(int slot, const CaptureEvent& event);

    void setDroppedEvents(int slot, std::uint64_t dropped);

    void finish(std::int64_t stopTick);

    std::vector<TrackPreview> previews(std::int64_t currentTick) const;

    std::vector<arrangement::MidiClip> finalClips() const;

    bool isBegun() const noexcept { return begun; }

private:
    struct OpenNote {
        int channel = 1;
        int pitch = 60;
        int velocity = 100;
        std::int64_t startTick = 0;
    };

    struct TrackState {
        std::string trackId;
        int slot = -1;
        bool overdub = true;
        arrangement::MidiClip clip;
        std::vector<OpenNote> open;
        bool sustainDown = false;
        bool hasLastTick = false;
        std::int64_t lastAbsoluteTick = 0;
        std::int64_t noteSequence = 0;
        bool finalized = false;
        bool hasContent = false;
        std::uint64_t droppedEvents = 0;
    };

    std::int64_t loopLengthTicks() const noexcept;
    std::int64_t clipOriginTick() const noexcept;

    void handleLoopWrap(TrackState& track);
    void processEvent(TrackState& track, const CaptureEvent& event);
    void closeOpenAt(TrackState& track, int channel, int pitch, std::int64_t localTick,
                     std::int64_t clipLength);
    void closeAllOpen(TrackState& track, std::int64_t endLocal, std::int64_t clipLength);
    void addClosedNote(TrackState& track, const OpenNote& open, std::int64_t duration);
    void finalizeTrack(TrackState& track, std::int64_t stopTick);

    arrangement::MidiClip buildClip(const TrackState& track, std::int64_t currentTick,
                                    bool includeOpen) const;

    RecorderSetup setup;
    std::vector<TrackState> tracks;
    std::array<int, maximumCaptureSlots> slotToTrack{};
    std::vector<arrangement::MidiClip> finalized;
    bool begun = false;
    bool finished = false;
};

}  // namespace ihub::recording
