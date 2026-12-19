#pragma once

#include "Transport.h"

#include "arrangement/PlaybackTypes.h"

#include <juce_audio_basics/juce_audio_basics.h>

#include <array>
#include <atomic>
#include <cstdint>
#include <memory>

namespace AudioEngine {

class ArrangementMidiScheduler final {
public:
    static constexpr int maximumSlots = 64;
    static constexpr int maximumHeldNotes = 512;
    static constexpr int maximumScratchEvents = 2048;
    static constexpr int maximumEventsPerBlock = 4096;
    static constexpr double jitterTicks = 1.0e-3;
    static constexpr double discontinuityTicks = 1.0e-2;

    ArrangementMidiScheduler();
    ~ArrangementMidiScheduler();

    void prepare(int numSlots, double sampleRate);

    void reset() noexcept;

    void beginBlock(const Transport::BlockTimeline& timeline,
                    const ihub::arrangement::PlaybackSnapshot* snapshot, bool arrangementActive,
                    std::uint64_t readyMask) noexcept;

    void fillTrackMidi(int slot, int numSamples, juce::MidiBuffer& destination,
                       bool trackAudible) noexcept;

    bool isTrackSounding(int slot) const noexcept;

    std::uint64_t getDebugNoteOnCount(int slot) const noexcept;

private:
    enum ScratchType : std::uint8_t {
        releaseAll = 0,
        releaseClip = 1,
        sustain = 2,
        noteOffEvent = 3,
        noteOnEvent = 4
    };

    struct HeldNote {
        std::uint32_t tag = 0;
        std::uint16_t clipIndex = 0;
        std::uint8_t channel = 1;
        std::uint8_t pitch = 0;
    };

    struct TrackState {
        std::uint64_t contentHash = 0;
        bool hasSnapshot = false;
        bool wasAudible = false;
        bool forceRelease = false;
        std::uint16_t sustainMask = 0;
        int heldCount = 0;
        HeldNote held[maximumHeldNotes]{};
    };

    struct BlockSegment {
        int startSample = 0;
        int endSample = 0;
        double startTick = 0.0;
        double endTick = 0.0;
        bool chase = false;
    };

    struct ScratchEvent {
        int sampleOffset = 0;
        std::uint8_t priority = 0;
        std::uint32_t sequence = 0;
        std::uint8_t type = releaseAll;
        std::uint8_t channel = 1;
        std::uint8_t pitch = 0;
        std::uint8_t value = 0;
        std::uint16_t sustainMask = 0;
        std::uint16_t clipIndex = 0;
        std::uint32_t tag = 0;
    };

    void gatherChase(const ihub::arrangement::PlaybackTrack& track, const BlockSegment& segment,
                     int segmentIndex) noexcept;
    void gatherSegmentEvents(const ihub::arrangement::PlaybackTrack& track,
                             const BlockSegment& segment) noexcept;
    void applySegment(const ihub::arrangement::PlaybackTrack& track, TrackState& state,
                      juce::MidiBuffer& destination, int numSamples, int& emittedNoteOns) noexcept;

    void releaseAllNotes(TrackState& state, juce::MidiBuffer& destination, int offset,
                         int numSamples) noexcept;
    void releaseClipNotes(TrackState& state, const ihub::arrangement::PlaybackClip& clip,
                          std::uint16_t clipIndex, juce::MidiBuffer& destination, int offset,
                          int numSamples) noexcept;
    void removeHeldByTag(TrackState& state, std::uint32_t tag) noexcept;
    int tickToOffset(double tick, const BlockSegment& segment) const noexcept;
    void pushScratch(const ScratchEvent& event) noexcept;
    void emitMidi(juce::MidiBuffer& destination, const std::uint8_t* bytes, int numBytes,
                  int sampleOffset, int numSamples) noexcept;

    std::unique_ptr<TrackState[]> tracks;
    std::unique_ptr<ScratchEvent[]> scratch;
    std::unique_ptr<std::atomic<bool>[]> sounding;
    std::array<std::atomic<std::uint64_t>, maximumSlots> debugNoteOns{};
    int slotCount = 0;
    double sampleRate = 48000.0;
    double ticksPerSample = 0.0;
    const ihub::arrangement::PlaybackSnapshot* snapshot = nullptr;
    bool arrangementActive = false;
    int segmentCount = 0;
    BlockSegment segments[Transport::BlockTimeline::maximumSegments]{};
    bool transportWasRunning = false;
    bool arrangementWasActive = false;
    double expectedEndTick = 0.0;
    int scratchCount = 0;
    std::uint32_t scratchSequence = 0;
    int blockAdded = 0;

    JUCE_DECLARE_NON_COPYABLE_WITH_LEAK_DETECTOR(ArrangementMidiScheduler)
};

}  // namespace AudioEngine
