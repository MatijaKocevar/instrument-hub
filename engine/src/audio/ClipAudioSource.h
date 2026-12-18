#pragma once

#include <juce_audio_basics/juce_audio_basics.h>

namespace AudioEngine {

class ClipAudioSource {
public:
    virtual ~ClipAudioSource() = default;

    virtual void mixInto(juce::AudioBuffer<float>& buffer, int numSamples) noexcept = 0;
};

}  // namespace AudioEngine
