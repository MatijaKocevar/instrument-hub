#pragma once

#include <cstdint>
#include <string>
#include <vector>

namespace Api {

struct SettingsState {
    double masterGain = 0.8;
    double masterBalance = 0.0;
    double masterLimiterThresholdDb = -0.3;
    double inputGain = 1.0;
    int midiChannel = 1;
    bool metronome = false;
};

struct TransportLoopState {
    bool enabled = false;
    std::int64_t startTick = 0;
    std::int64_t endTick = 4 * 4 * 960;
};

struct TransportTimeSignatureState {
    int numerator = 4;
    int denominator = 4;
};

struct TransportState {
    bool playing = false;
    double bpm = 120.0;
    double ppq = 0.0;
    std::int64_t positionSamples = 0;
    std::int64_t positionTicks = 0;

    TransportLoopState loop;
    TransportTimeSignatureState timeSignature;
    bool metronome = false;
    int countInBars = 0;
    bool countingIn = false;
    int countInBarsRemaining = 0;
    int countInBeatsRemaining = 0;

    int bar = 1;
    int beat = 1;
    int sixteenth = 1;
    double tapTempoBpm = 0.0;

    bool recording = false;
    std::vector<std::string> recordingTracks;
    bool tempoLocked = false;
};

}  // namespace Api
