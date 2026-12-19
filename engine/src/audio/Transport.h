#pragma once

#include "TapTempo.h"
#include "TransportTiming.h"

#include <atomic>
#include <cstdint>

namespace AudioEngine {

class Transport final {
public:
    enum class SyncSource { internal, external };

    struct LoopState {
        bool enabled = false;
        std::int64_t startTick = 0;
        std::int64_t endTick = 4 * 4 * transportTiming::ppqTicksPerQuarterNote;
    };

    struct TimeSignatureState {
        int numerator = 4;
        int denominator = 4;
    };

    struct Snapshot {
        bool playing = false;
        double bpm = 120.0;
        double ppq = 0.0;
        std::int64_t positionSamples = 0;
        std::int64_t positionTicks = 0;

        double sampleRate = 0.0;
        int maximumBlockSize = 0;

        SyncSource syncSource = SyncSource::internal;
        bool externalClockLocked = false;

        double tapTempoBpm = 0.0;

        LoopState loop;
        TimeSignatureState timeSignature;
        bool metronome = false;
        int countInBars = 0;
        bool countingIn = false;
        int countInBarsRemaining = 0;
        int countInBeatsRemaining = 0;
        int bar = 1;
        int beat = 1;
        int sixteenth = 1;
    };

    struct ExternalSync {
        bool locked = false;

        bool playing = false;
        double bpm = 120.0;
        double ppq = 0.0;
        std::int64_t positionSamples = 0;
    };

    struct ClickEvent {
        int sampleOffset = 0;
        bool accent = false;
    };

    struct BlockOutputs {
        static constexpr int maximumClicks = 16;

        ClickEvent clicks[maximumClicks]{};
        int clickCount = 0;
        int loopWrapSampleOffset = -1;
        bool startedCountIn = false;
        bool finishedCountIn = false;
    };

    struct BlockTimeline {
        static constexpr int maximumSegments = 128;

        struct Segment {
            int startSample = 0;
            int endSample = 0;
            double startTick = 0.0;
        };

        Segment segments[maximumSegments]{};
        int segmentCount = 0;
        double ticksPerSample = 0.0;
        std::uint64_t runGeneration = 0;
        bool playing = false;
    };

    static constexpr double minBpm = 20.0;
    static constexpr double maxBpm = 300.0;
    static constexpr double defaultBpm = 120.0;

    static constexpr int ppqTicksPerQuarterNote = transportTiming::ppqTicksPerQuarterNote;
    static constexpr int tapHistorySize = TapTempo::defaultHistorySize;

    static constexpr int defaultTimeSignatureNumerator = 4;
    static constexpr int defaultTimeSignatureDenominator = 4;
    static constexpr int maxCountInBars = 32;
    static constexpr std::int64_t maxTimelineTicks = 1'000'000'000'000'000;
    static constexpr std::int64_t defaultLoopEndTick =
        static_cast<std::int64_t>(4 * defaultTimeSignatureNumerator) * ppqTicksPerQuarterNote;

    Transport() = default;
    ~Transport() = default;

    Transport(const Transport&) = delete;
    Transport& operator=(const Transport&) = delete;

    void prepare(double sampleRate, int maximumBlockSize) noexcept;

    void reset() noexcept;

    void rewind() noexcept;

    void start() noexcept;
    void stop() noexcept;
    void setPlaying(bool shouldPlay) noexcept;
    bool isPlaying() const noexcept;
    bool isCountingIn() const noexcept;
    bool isRunning() const noexcept;

    void setBpm(double newBpm) noexcept;
    double getBpm() const noexcept;

    void setPpq(double newPpq) noexcept;

    void setPositionSamples(std::int64_t newPositionSamples) noexcept;

    double getPpq() const noexcept;
    std::int64_t getPositionSamples() const noexcept;

    double getSampleRate() const noexcept;
    int getMaximumBlockSize() const noexcept;

    BlockOutputs process(int numSamples) noexcept;

    double getSamplesPerQuarterNote() const noexcept;

    double getPpqAtSampleOffset(int offsetSamples) const noexcept;

    void setLoop(const LoopState& newLoop) noexcept;
    LoopState getLoop() const noexcept;

    void setTimeSignature(int numerator, int denominator) noexcept;
    TimeSignatureState getTimeSignature() const noexcept;

    void setMetronome(bool enabled) noexcept;
    bool isMetronomeEnabled() const noexcept;

    void setCountInBars(int bars) noexcept;
    int getCountInBars() const noexcept;

    double tapAt(double timestampSeconds) noexcept;

    double tap() noexcept;

    void resetTapTempo() noexcept;

    double getTapTempoBpm() const noexcept;

    void setSyncSource(SyncSource newSource) noexcept;
    SyncSource getSyncSource() const noexcept;

    bool applyExternalSync(const ExternalSync& sync) noexcept;

    bool isExternalClockLocked() const noexcept;

    Snapshot snapshot() const noexcept;

    const BlockTimeline& getBlockTimeline() const noexcept { return blockTimeline; }

private:
    struct TimingState {
        std::uint64_t seenGeneration = 0;
        bool inCountIn = false;
        double countInPpq = 0.0;
        int countInBeatIndex = 0;
        int countInTotalBeats = 0;
        double countInBeatLengthPpq = 0.25;
        double countInTotalPpq = 0.0;
    };

    static double clampBpm(double bpm) noexcept;
    static bool validLoop(const LoopState& loop) noexcept;
    static std::int64_t clampTimelineTick(std::int64_t tick) noexcept;
    static double wrapPpqIntoLoop(double positionPpq, const LoopState& loop) noexcept;

    void updatePositionSamplesFromPpq(double positionPpq) noexcept;
    void wrapPositionIntoLoop() noexcept;
    void publishCountInRemaining(int beatsRemaining, int barsRemaining) noexcept;

    std::atomic<double> sampleRate{0.0};
    std::atomic<int> maximumBlockSize{0};

    std::atomic<bool> playingIntent{false};
    std::atomic<bool> playing{false};
    std::atomic<bool> countingIn{false};
    std::atomic<int> countInBarsRemaining{0};
    std::atomic<int> countInBeatsRemaining{0};
    std::atomic<std::uint64_t> runGeneration{0};

    std::atomic<double> bpm{defaultBpm};
    std::atomic<double> ppq{0.0};
    std::atomic<std::int64_t> positionSamples{0};

    std::atomic<bool> loopEnabled{false};
    std::atomic<std::int64_t> loopStartTick{0};
    std::atomic<std::int64_t> loopEndTick{defaultLoopEndTick};

    std::atomic<int> timeSignatureNumerator{defaultTimeSignatureNumerator};
    std::atomic<int> timeSignatureDenominator{defaultTimeSignatureDenominator};

    std::atomic<bool> metronomeEnabled{false};
    std::atomic<int> countInBars{0};

    std::atomic<SyncSource> syncSource{SyncSource::internal};
    std::atomic<bool> externalClockLocked{false};

    TimingState timing;
    TapTempo tapTempo;
    BlockTimeline blockTimeline;
};

}  // namespace AudioEngine
