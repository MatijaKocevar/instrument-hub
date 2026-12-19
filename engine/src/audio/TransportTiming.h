#pragma once

#include <cmath>

namespace AudioEngine::transportTiming {

inline constexpr int ppqTicksPerQuarterNote = 960;
inline constexpr int ticksPerSixteenthNote = ppqTicksPerQuarterNote / 4;
inline constexpr int minTimeSignatureValue = 1;
inline constexpr int maxTimeSignatureValue = 32;

inline constexpr bool isPowerOfTwo(int value) noexcept {
    return value > 0 && (value & (value - 1)) == 0;
}

inline constexpr bool isValidTimeSignature(int numerator, int denominator) noexcept {
    return numerator >= minTimeSignatureValue && numerator <= maxTimeSignatureValue &&
           denominator >= minTimeSignatureValue && denominator <= maxTimeSignatureValue &&
           isPowerOfTwo(denominator);
}

inline constexpr int ticksPerBeat(int denominator) noexcept {
    return denominator > 0 ? (ppqTicksPerQuarterNote * 4) / denominator : ppqTicksPerQuarterNote;
}

inline constexpr int ticksPerBar(int numerator, int denominator) noexcept {
    return ticksPerBeat(denominator) * (numerator > 0 ? numerator : 4);
}

inline constexpr double ppqPerBeat(int denominator) noexcept {
    return 4.0 / static_cast<double>(denominator > 0 ? denominator : 4);
}

inline constexpr double ppqPerBar(int numerator, int denominator) noexcept {
    return ppqPerBeat(denominator) * static_cast<double>(numerator > 0 ? numerator : 4);
}

inline constexpr double ppqTicksToQuarterNotes(double ticks) noexcept {
    return ticks / static_cast<double>(ppqTicksPerQuarterNote);
}

inline constexpr double quarterNotesToPpqTicks(double ppq) noexcept {
    return ppq * static_cast<double>(ppqTicksPerQuarterNote);
}

inline int barAtPpq(double ppq, int numerator, int denominator) noexcept {
    const double barLength = ppqPerBar(numerator, denominator);

    if (!(ppq > 0.0) || !(barLength > 0.0)) return 1;

    return static_cast<int>(std::floor(ppq / barLength + 1.0e-9)) + 1;
}

inline int beatAtPpq(double ppq, int numerator, int denominator) noexcept {
    const double barLength = ppqPerBar(numerator, denominator);
    const double beatLength = ppqPerBeat(denominator);

    if (!(ppq > 0.0) || !(barLength > 0.0) || !(beatLength > 0.0)) return 1;

    double positionInBar = std::fmod(ppq, barLength);

    if (positionInBar < 0.0) positionInBar += barLength;

    return static_cast<int>(std::floor(positionInBar / beatLength + 1.0e-9)) + 1;
}

inline int sixteenthAtPpq(double ppq, int numerator, int denominator) noexcept {
    const double barLength = ppqPerBar(numerator, denominator);
    const double beatLength = ppqPerBeat(denominator);
    const double sixteenthLength = 0.25;

    if (!(ppq > 0.0) || !(barLength > 0.0) || !(beatLength > 0.0)) return 1;

    double positionInBar = std::fmod(ppq, barLength);

    if (positionInBar < 0.0) positionInBar += barLength;

    double positionInBeat = std::fmod(positionInBar, beatLength);

    if (positionInBeat < 0.0) positionInBeat += beatLength;

    int index = static_cast<int>(std::floor(positionInBeat / sixteenthLength + 1.0e-9)) + 1;
    const int maximumIndex = static_cast<int>(std::llround(beatLength / sixteenthLength));

    if (maximumIndex > 0 && index > maximumIndex) index = maximumIndex;

    return index;
}

}  // namespace AudioEngine::transportTiming
