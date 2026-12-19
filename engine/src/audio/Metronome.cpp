#include "Metronome.h"

#include <cmath>

namespace AudioEngine {

namespace {
constexpr double pi = 3.14159265358979323846;
constexpr double clickLengthSeconds = 0.035;
constexpr double accentFrequencyHz = 1760.0;
constexpr double normalFrequencyHz = 880.0;
constexpr double decaySeconds = 0.010;

std::vector<float> makeClick(double sampleRate, double frequencyHz, float amplitude) {
    const int length = juce::jmax(1, juce::roundToInt(clickLengthSeconds * sampleRate));
    std::vector<float> click(static_cast<std::size_t>(length), 0.0f);

    for (int frame = 0; frame < length; ++frame) {
        const double time = static_cast<double>(frame) / sampleRate;
        const double attack = juce::jmin(1.0, time / 0.0008);
        const double envelope = std::exp(-time / decaySeconds) * attack;
        const double value = std::sin(2.0 * pi * frequencyHz * time) * envelope * amplitude;
        click[static_cast<std::size_t>(frame)] = static_cast<float>(value);
    }

    return click;
}
}  // namespace

void Metronome::prepare(double newSampleRate) {
    sampleRate = newSampleRate > 0.0 ? newSampleRate : 48000.0;
    accentClick = makeClick(sampleRate, accentFrequencyHz, 0.9f);
    normalClick = makeClick(sampleRate, normalFrequencyHz, 0.65f);
    reset();
}

void Metronome::releaseResources() {
    accentClick.clear();
    normalClick.clear();
    reset();
}

void Metronome::reset() noexcept {
    for (auto& voice : voices) {
        voice.buffer = nullptr;
        voice.position = 0;
        voice.startOffset = 0;
        voice.active = false;
    }
}

void Metronome::trigger(int sampleOffset, bool accent) noexcept {
    const auto& click = accent ? accentClick : normalClick;

    if (click.empty()) return;

    Voice* target = nullptr;
    Voice* oldest = nullptr;

    for (auto& voice : voices) {
        if (!voice.active) {
            target = &voice;
            break;
        }

        if (oldest == nullptr || voice.position > oldest->position) oldest = &voice;
    }

    if (target == nullptr) target = oldest;

    if (target == nullptr) return;

    target->buffer = &click;
    target->position = 0;
    target->startOffset = juce::jmax(0, sampleOffset);
    target->active = true;
}

void Metronome::mix(juce::AudioBuffer<float>& destination, int numSamples) noexcept {
    const int samples = juce::jmin(numSamples, destination.getNumSamples());
    const int channels = destination.getNumChannels();

    if (samples <= 0 || channels <= 0) return;

    for (auto& voice : voices) {
        if (!voice.active || voice.buffer == nullptr) continue;

        const int begin = juce::jlimit(0, samples, voice.startOffset);
        voice.startOffset = 0;
        int frame = begin;

        for (; frame < samples && voice.position < voice.buffer->size();
             ++frame, ++voice.position) {
            const float value =
                (*voice.buffer)[voice.position] * outputGain;

            for (int channel = 0; channel < channels; ++channel)
                destination.addSample(channel, frame, value);
        }

        if (voice.position >= voice.buffer->size()) voice.active = false;
    }
}

}  // namespace AudioEngine
