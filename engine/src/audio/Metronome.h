#pragma once

#include <juce_audio_basics/juce_audio_basics.h>

#include <cstddef>
#include <vector>

namespace AudioEngine {

class Metronome final {
public:
    static constexpr int maximumVoices = 4;
    static constexpr float outputGain = 0.35f;

    Metronome() = default;
    ~Metronome() = default;

    void prepare(double sampleRate);
    void releaseResources();

    void reset() noexcept;

    void trigger(int sampleOffset, bool accent) noexcept;

    void mix(juce::AudioBuffer<float>& destination, int numSamples) noexcept;

private:
    struct Voice {
        const std::vector<float>* buffer = nullptr;
        std::size_t position = 0;
        int startOffset = 0;
        bool active = false;
    };

    std::vector<float> accentClick;
    std::vector<float> normalClick;
    Voice voices[maximumVoices]{};
    double sampleRate = 48000.0;

    JUCE_DECLARE_NON_COPYABLE_WITH_LEAK_DETECTOR(Metronome)
};

}  // namespace AudioEngine
