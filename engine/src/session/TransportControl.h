#pragma once

#include "audio/FxRack.h"
#include "audio/Metronome.h"
#include "audio/Transport.h"

namespace ihub::session {

class TransportControl {
public:
    void prepare(double sampleRate, int maximumBlockSize, int numChannels = 2) noexcept;
    void reset() noexcept;
    void rewind() noexcept;
    void process(int numSamples) noexcept;
    void mixMetronome(juce::AudioBuffer<float>& destination, int numSamples) noexcept;

    AudioEngine::Transport& getTransport() noexcept { return transport; }
    const AudioEngine::Transport& getTransport() const noexcept { return transport; }

    AudioEngine::FxTransport getFxTransport() const noexcept;

private:
    AudioEngine::Transport transport;
    AudioEngine::Metronome metronome;
};

}  // namespace ihub::session
