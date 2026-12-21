#include "Transport.h"

#include <algorithm>
#include <cmath>
#include <limits>

namespace AudioEngine {

namespace {
constexpr double sampleEpsilon = 1.0e-9;
constexpr double ppqEpsilon = 1.0e-12;

int clickOffset(double consumedSamples, int numSamples) noexcept {
    const double floored = std::floor(consumedSamples + 1.0e-6);

    if (floored <= 0.0) return 0;

    if (floored >= static_cast<double>(numSamples)) return numSamples - 1;

    return static_cast<int>(floored);
}

int wrapOffset(double consumedSamples, int numSamples) noexcept {
    if (!(consumedSamples > 0.0)) return 0;

    if (consumedSamples >= static_cast<double>(numSamples)) return numSamples;

    return static_cast<int>(std::floor(consumedSamples + 1.0e-6));
}
}  // namespace

Transport::BlockOutputs Transport::process(int numSamples) noexcept {
    BlockOutputs outputs;

    if (numSamples <= 0) return outputs;

    const bool intent = playingIntent.load(std::memory_order_acquire);
    const auto generation = runGeneration.load(std::memory_order_acquire);
    blockTimeline = {};
    blockTimeline.runGeneration = generation;

    if (!intent) {
        if (timing.inCountIn || timing.seenGeneration != generation) {
            timing = {};
            timing.seenGeneration = generation;
        }

        playing.store(false, std::memory_order_relaxed);

        if (countingIn.load(std::memory_order_relaxed))
            countingIn.store(false, std::memory_order_relaxed);

        if (countInBeatsRemaining.load(std::memory_order_relaxed) != 0 ||
            countInBarsRemaining.load(std::memory_order_relaxed) != 0)
            publishCountInRemaining(0, 0);

        return outputs;
    }

    const TimeSignatureState signature = getTimeSignature();
    const LoopState loopState = getLoop();
    const bool loopActive = loopState.enabled && loopState.endTick > loopState.startTick;
    const double loopStartPpq =
        transportTiming::ppqTicksToQuarterNotes(static_cast<double>(loopState.startTick));
    const double loopEndPpq =
        transportTiming::ppqTicksToQuarterNotes(static_cast<double>(loopState.endTick));
    const double loopLengthPpq = loopEndPpq - loopStartPpq;
    const double beatLengthPpq = transportTiming::ppqPerBeat(signature.denominator);

    const double rate = sampleRate.load(std::memory_order_relaxed);
    const double tempo = bpm.load(std::memory_order_relaxed);
    const bool timingValid = rate > 0.0 && tempo > 0.0;
    const double ppqPerSample = timingValid ? tempo / (60.0 * rate) : 0.0;
    blockTimeline.ticksPerSample = ppqPerSample * ppqTicksPerQuarterNote;

    if (timing.seenGeneration != generation) {
        timing = {};
        timing.seenGeneration = generation;

        const int bars = std::clamp(countInBars.load(std::memory_order_acquire), 0, maxCountInBars);

        if (bars > 0) {
            const int beatsPerBar = std::max(1, signature.numerator);

            timing.inCountIn = true;
            timing.countInPpq = 0.0;
            timing.countInBeatIndex = 0;
            timing.countInTotalBeats = bars * beatsPerBar;
            timing.countInBeatLengthPpq = transportTiming::ppqPerBeat(signature.denominator);
            timing.countInTotalPpq =
                timing.countInBeatLengthPpq * static_cast<double>(timing.countInTotalBeats);
            playing.store(false, std::memory_order_release);
            countingIn.store(true, std::memory_order_release);
            publishCountInRemaining(timing.countInTotalBeats, bars);
            outputs.startedCountIn = true;
        } else {
            timing.inCountIn = false;
            playing.store(true, std::memory_order_release);
            countingIn.store(false, std::memory_order_release);
            publishCountInRemaining(0, 0);
        }
    }

    double p = ppq.load(std::memory_order_relaxed);
    const std::int64_t startPosition = positionSamples.load(std::memory_order_relaxed);

    if (loopActive) {
        const double wrapped = wrapPpqIntoLoop(p, loopState);

        if (std::abs(wrapped - p) > ppqEpsilon) {
            p = wrapped;
            outputs.loopWrapSampleOffset = 0;
        }
    }

    double consumed = 0.0;
    double remaining = static_cast<double>(numSamples);
    double playbackSamples = 0.0;
    int segmentStartSample = -1;
    double segmentStartTick = 0.0;

    const auto finishSegment = [&](int endSample) {
        if (segmentStartSample < 0) return;

        if (endSample > segmentStartSample &&
            blockTimeline.segmentCount < BlockTimeline::maximumSegments) {
            auto& segment = blockTimeline.segments[blockTimeline.segmentCount++];
            segment.startSample = segmentStartSample;
            segment.endSample = endSample;
            segment.startTick = segmentStartTick;
        }

        segmentStartSample = -1;
    };

    const auto startSegment = [&](int startSample, double ppqPosition) {
        segmentStartSample = startSample;
        segmentStartTick = ppqPosition * ppqTicksPerQuarterNote;
    };

    const auto updateRemainingPublished = [&]() {
        if (!timing.inCountIn) {
            publishCountInRemaining(0, 0);
            return;
        }

        if (!(timing.countInBeatLengthPpq > 0.0)) return;

        int elapsed = static_cast<int>(
            std::floor(timing.countInPpq / timing.countInBeatLengthPpq + sampleEpsilon));
        elapsed = std::clamp(elapsed, 0, timing.countInTotalBeats);

        const int beatsRemaining = timing.countInTotalBeats - elapsed;
        const int beatsPerBar = std::max(1, signature.numerator);
        const int barsRemaining =
            beatsRemaining > 0 ? (beatsRemaining + beatsPerBar - 1) / beatsPerBar : 0;
        publishCountInRemaining(beatsRemaining, barsRemaining);
    };

    if (!timingValid) {
        if (timing.inCountIn) {
            ppq.store(p, std::memory_order_relaxed);
            updateRemainingPublished();
            return outputs;
        }

        if (playing.load(std::memory_order_acquire))
            positionSamples.store(startPosition + numSamples, std::memory_order_relaxed);

        ppq.store(p, std::memory_order_relaxed);
        return outputs;
    }

    while (timing.inCountIn && remaining > sampleEpsilon) {
        const double beatLength = timing.countInBeatLengthPpq;
        const double totalPpq = timing.countInTotalPpq;
        const bool hasNextBeat = timing.countInBeatIndex < timing.countInTotalBeats;
        const double nextBeatPpq = static_cast<double>(timing.countInBeatIndex) * beatLength;

        double samplesToEnd = (totalPpq - timing.countInPpq) / ppqPerSample;

        if (samplesToEnd < 0.0) samplesToEnd = 0.0;

        double samplesToBeat = std::numeric_limits<double>::infinity();

        if (hasNextBeat) {
            samplesToBeat = (nextBeatPpq - timing.countInPpq) / ppqPerSample;

            if (samplesToBeat < 0.0) samplesToBeat = 0.0;
        }

        const bool endNext = samplesToEnd <= samplesToBeat + sampleEpsilon;
        const double eventSamples = endNext ? samplesToEnd : samplesToBeat;

        if (eventSamples < remaining - sampleEpsilon) {
            consumed += eventSamples;
            remaining -= eventSamples;

            if (endNext) {
                timing.countInPpq = totalPpq;
                timing.inCountIn = false;
                timing.countInBeatIndex = timing.countInTotalBeats;
                playing.store(true, std::memory_order_release);
                countingIn.store(false, std::memory_order_release);
                publishCountInRemaining(0, 0);
                outputs.finishedCountIn = true;
                break;
            }

            timing.countInPpq = nextBeatPpq;

            if (outputs.clickCount < BlockOutputs::maximumClicks) {
                const int accentPeriod = std::max(1, signature.numerator);
                outputs.clicks[outputs.clickCount++] = {
                    clickOffset(consumed, numSamples),
                    (timing.countInBeatIndex % accentPeriod) == 0};
            }

            ++timing.countInBeatIndex;
        } else {
            timing.countInPpq += remaining * ppqPerSample;
            consumed += remaining;
            remaining = 0.0;

            if (timing.countInPpq >= totalPpq - sampleEpsilon) {
                timing.countInPpq = totalPpq;
                timing.inCountIn = false;
                timing.countInBeatIndex = timing.countInTotalBeats;
                playing.store(true, std::memory_order_release);
                countingIn.store(false, std::memory_order_release);
                publishCountInRemaining(0, 0);
                outputs.finishedCountIn = true;
            }
        }
    }

    if (!timing.inCountIn && remaining > sampleEpsilon) {
        if (!playing.load(std::memory_order_acquire))
            playing.store(true, std::memory_order_release);

        const int startOffset = wrapOffset(consumed, numSamples);

        if (startOffset < numSamples) startSegment(startOffset, p);

        const auto beatIndexAtOrAfter = [beatLengthPpq](double positionPpq) -> long long {
            const double index = std::ceil(positionPpq / beatLengthPpq - 1.0e-9);
            return index < 0.0 ? 0 : static_cast<long long>(index);
        };

        const bool metronomeOn = isMetronomeEnabled();
        long long beatIndex = beatIndexAtOrAfter(p);
        double nextBeatPpq = static_cast<double>(beatIndex) * beatLengthPpq;
        const long long accentPeriod = std::max(1, signature.numerator);
        int guard = 0;
        const int maximumIterations = numSamples * 2 + 64;

        while (remaining > sampleEpsilon && guard++ < maximumIterations) {
            if (loopActive && p >= loopEndPpq - ppqEpsilon) {
                p = wrapPpqIntoLoop(p, loopState);
                const int wrapOff = wrapOffset(consumed, numSamples);
                finishSegment(wrapOff);

                if (wrapOff < numSamples) startSegment(wrapOff, p);

                beatIndex = beatIndexAtOrAfter(p);
                nextBeatPpq = static_cast<double>(beatIndex) * beatLengthPpq;
                continue;
            }

            const double samplesToWrap = loopActive ? std::max(0.0, (loopEndPpq - p) / ppqPerSample)
                                                    : std::numeric_limits<double>::infinity();
            const double samplesToBeat = metronomeOn
                                             ? std::max(0.0, (nextBeatPpq - p) / ppqPerSample)
                                             : std::numeric_limits<double>::infinity();
            const bool wrapNext = loopActive && samplesToWrap <= samplesToBeat + sampleEpsilon;
            const double eventSamples = wrapNext ? samplesToWrap : samplesToBeat;

            if (eventSamples < remaining - sampleEpsilon) {
                consumed += eventSamples;
                playbackSamples += eventSamples;
                remaining -= eventSamples;

                if (wrapNext) {
                    if (loopLengthPpq > 0.0) {
                        p = loopStartPpq;
                    }

                    const int wrapOff = wrapOffset(consumed, numSamples);
                    finishSegment(wrapOff);

                    if (wrapOff < numSamples) startSegment(wrapOff, p);

                    if (outputs.loopWrapSampleOffset < 0) outputs.loopWrapSampleOffset = wrapOff;

                    beatIndex = beatIndexAtOrAfter(p);
                    nextBeatPpq = static_cast<double>(beatIndex) * beatLengthPpq;
                } else {
                    p = nextBeatPpq;

                    if (outputs.clickCount < BlockOutputs::maximumClicks) {
                        outputs.clicks[outputs.clickCount++] = {clickOffset(consumed, numSamples),
                                                                (beatIndex % accentPeriod) == 0};
                    }

                    ++beatIndex;
                    nextBeatPpq = static_cast<double>(beatIndex) * beatLengthPpq;
                }
            } else {
                const double advanced = remaining;
                p += advanced * ppqPerSample;
                consumed += advanced;
                playbackSamples += advanced;
                remaining = 0.0;

                if (loopActive && p >= loopEndPpq - ppqEpsilon) {
                    p = wrapPpqIntoLoop(p, loopState);

                    if (outputs.loopWrapSampleOffset < 0)
                        outputs.loopWrapSampleOffset = wrapOffset(consumed, numSamples);
                }
            }
        }
    }

    if (timing.inCountIn) {
        ppq.store(p, std::memory_order_relaxed);
        updateRemainingPublished();
        return outputs;
    }

    finishSegment(numSamples);
    blockTimeline.playing = blockTimeline.segmentCount > 0;

    const auto positionLimit = static_cast<double>(std::numeric_limits<std::int64_t>::max());

    if (loopActive) {
        const double frames = p * 60.0 * rate / tempo;

        if (frames >= 0.0 && frames < positionLimit)
            positionSamples.store(static_cast<std::int64_t>(std::llround(frames)),
                                  std::memory_order_relaxed);
    } else if (playbackSamples > 0.0) {
        const double frames = static_cast<double>(startPosition) + playbackSamples;

        if (frames >= 0.0 && frames < positionLimit)
            positionSamples.store(static_cast<std::int64_t>(std::llround(frames)),
                                  std::memory_order_relaxed);
    }

    ppq.store(p, std::memory_order_relaxed);
    return outputs;
}

}  // namespace AudioEngine
