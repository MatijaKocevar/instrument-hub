#pragma once

#include <juce_audio_basics/juce_audio_basics.h>

namespace AudioEngine {

class ArrangementMidiScheduler {
public:
    virtual ~ArrangementMidiScheduler() = default;

    virtual void fillTrackMidi(int slot, int numSamples,
                               juce::MidiBuffer& destination) noexcept = 0;
};

}  // namespace AudioEngine
