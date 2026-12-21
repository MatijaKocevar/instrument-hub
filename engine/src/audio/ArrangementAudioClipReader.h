#pragma once

#include "ClipAudioSource.h"
#include "Transport.h"

#include "arrangement/PlaybackTypes.h"

#include <atomic>
#include <cstdint>

namespace AudioEngine {

class ArrangementAudioClipReader final : public ClipAudioSource {
public:
    ArrangementAudioClipReader() = default;

    void prepare(int newSlotIndex, double newSampleRate, int newMaxChannels) noexcept;

    void reset() noexcept;

    void beginBlock(const Transport::BlockTimeline& timeline,
                    const ihub::arrangement::PlaybackSnapshot* snapshot, bool arrangementActive,
                    std::uint64_t readyMask, bool slotPlaybackMuted) noexcept;

    void mixInto(juce::AudioBuffer<float>& buffer, int numSamples) noexcept override;

    bool isSounding() const noexcept;

private:
    struct Segment {
        int startSample = 0;
        int endSample = 0;
        double startTick = 0.0;
    };

    void mixClip(const ihub::arrangement::PlaybackAudioClip& clip, juce::AudioBuffer<float>& buffer,
                 int numSamples) noexcept;

    int slotIndex = -1;
    int maxChannels = 2;
    double engineSampleRate = 48000.0;
    const ihub::arrangement::PlaybackTrack* track = nullptr;
    Segment segments[Transport::BlockTimeline::maximumSegments]{};
    int segmentCount = 0;
    double ticksPerSample = 0.0;
    int samplesPerBlock = 0;
    bool blockProduced = false;
    std::atomic<bool> sounding{false};
};

}  // namespace AudioEngine
