#include "TransportControl.h"

namespace ihub::session {

void TransportControl::prepare(double sampleRate, int maximumBlockSize, int numChannels) noexcept {
    (void)numChannels;
    transport.prepare(sampleRate, maximumBlockSize);
    metronome.prepare(sampleRate > 0.0 ? sampleRate : 48000.0);
}

void TransportControl::reset() noexcept {
    transport.reset();
    metronome.reset();
}

void TransportControl::rewind() noexcept {
    transport.rewind();
    metronome.reset();
}

void TransportControl::process(int numSamples) noexcept {
    const auto outputs = transport.process(numSamples);

    if (!transport.isRunning()) metronome.reset();

    for (int index = 0; index < outputs.clickCount; ++index) {
        const auto& click = outputs.clicks[index];
        metronome.trigger(click.sampleOffset, click.accent);
    }
}

void TransportControl::mixMetronome(juce::AudioBuffer<float>& destination,
                                    int numSamples) noexcept {
    if (!transport.isRunning()) return;

    metronome.mix(destination, numSamples);
}

AudioEngine::FxTransport TransportControl::getFxTransport() const noexcept {
    const auto snapshot = transport.snapshot();

    AudioEngine::FxTransport result;
    result.playing = snapshot.playing;
    result.bpm = snapshot.bpm;
    result.ppq = snapshot.ppq;
    return result;
}

}  // namespace ihub::session
