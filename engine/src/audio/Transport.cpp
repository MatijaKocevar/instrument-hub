#include "Transport.h"

#include <algorithm>
#include <cmath>
#include <limits>

namespace AudioEngine {

namespace {
constexpr double positionEpsilon = 1.0e-12;
}

double Transport::clampBpm(double tempo) noexcept { return std::clamp(tempo, minBpm, maxBpm); }

bool Transport::validLoop(const LoopState& loopState) noexcept {
    return loopState.startTick >= 0 && loopState.endTick > loopState.startTick &&
           loopState.endTick <= maxTimelineTicks;
}

std::int64_t Transport::clampTimelineTick(std::int64_t tick) noexcept {
    return std::clamp<std::int64_t>(tick, 0, maxTimelineTicks);
}

double Transport::wrapPpqIntoLoop(double positionPpq, const LoopState& loopState) noexcept {
    if (!loopState.enabled || loopState.endTick <= loopState.startTick) return positionPpq;

    const double startPpq =
        transportTiming::ppqTicksToQuarterNotes(static_cast<double>(loopState.startTick));
    const double endPpq =
        transportTiming::ppqTicksToQuarterNotes(static_cast<double>(loopState.endTick));
    const double lengthPpq = endPpq - startPpq;

    if (!(lengthPpq > 0.0)) return positionPpq;

    if (positionPpq < endPpq - positionEpsilon) return positionPpq;

    double offset = std::fmod(positionPpq - startPpq, lengthPpq);

    if (offset < 0.0) offset += lengthPpq;

    if (lengthPpq - offset <= positionEpsilon) offset = 0.0;

    return startPpq + offset;
}

void Transport::updatePositionSamplesFromPpq(double positionPpq) noexcept {
    const double rate = sampleRate.load(std::memory_order_relaxed);
    const double tempo = bpm.load(std::memory_order_relaxed);

    if (!(rate > 0.0) || !(tempo > 0.0)) return;

    const double frames = positionPpq * 60.0 / tempo * rate;

    if (!std::isfinite(frames) || frames < 0.0) return;

    const auto limit = static_cast<double>(std::numeric_limits<std::int64_t>::max());

    if (frames >= limit) {
        positionSamples.store(std::numeric_limits<std::int64_t>::max(), std::memory_order_relaxed);
        return;
    }

    positionSamples.store(static_cast<std::int64_t>(std::llround(frames)),
                          std::memory_order_relaxed);
}

void Transport::wrapPositionIntoLoop() noexcept {
    const LoopState loopState = getLoop();

    if (!loopState.enabled) return;

    const double currentPpq = ppq.load(std::memory_order_relaxed);
    const double wrappedPpq = wrapPpqIntoLoop(currentPpq, loopState);

    if (std::abs(wrappedPpq - currentPpq) <= positionEpsilon) return;

    ppq.store(wrappedPpq, std::memory_order_relaxed);
    updatePositionSamplesFromPpq(wrappedPpq);
}

void Transport::publishCountInRemaining(int beatsRemaining, int barsRemaining) noexcept {
    countInBeatsRemaining.store(beatsRemaining > 0 ? beatsRemaining : 0, std::memory_order_relaxed);
    countInBarsRemaining.store(barsRemaining > 0 ? barsRemaining : 0, std::memory_order_relaxed);
}

void Transport::prepare(double newSampleRate, int newMaximumBlockSize) noexcept {
    const bool validRate = std::isfinite(newSampleRate) && newSampleRate > 0.0;

    sampleRate.store(validRate ? newSampleRate : 0.0, std::memory_order_relaxed);
    maximumBlockSize.store(newMaximumBlockSize > 0 ? newMaximumBlockSize : 0,
                           std::memory_order_relaxed);
}

void Transport::reset() noexcept {
    playingIntent.store(false, std::memory_order_relaxed);
    runGeneration.fetch_add(1, std::memory_order_relaxed);
    playing.store(false, std::memory_order_relaxed);
    countingIn.store(false, std::memory_order_relaxed);
    publishCountInRemaining(0, 0);

    bpm.store(defaultBpm, std::memory_order_relaxed);
    ppq.store(0.0, std::memory_order_relaxed);
    positionSamples.store(0, std::memory_order_relaxed);

    loopEnabled.store(false, std::memory_order_relaxed);
    loopStartTick.store(0, std::memory_order_relaxed);
    loopEndTick.store(defaultLoopEndTick, std::memory_order_relaxed);

    timeSignatureNumerator.store(defaultTimeSignatureNumerator, std::memory_order_relaxed);
    timeSignatureDenominator.store(defaultTimeSignatureDenominator, std::memory_order_relaxed);

    metronomeEnabled.store(false, std::memory_order_relaxed);
    countInBars.store(0, std::memory_order_relaxed);

    syncSource.store(SyncSource::internal, std::memory_order_relaxed);
    externalClockLocked.store(false, std::memory_order_relaxed);

    timing = {};
    resetTapTempo();
}

void Transport::rewind() noexcept {
    ppq.store(0.0, std::memory_order_relaxed);
    positionSamples.store(0, std::memory_order_relaxed);
}

void Transport::start() noexcept { setPlaying(true); }

void Transport::stop() noexcept { setPlaying(false); }

void Transport::setPlaying(bool shouldPlay) noexcept {
    const bool wasIntended = playingIntent.load(std::memory_order_acquire);

    if (shouldPlay == wasIntended) return;

    if (!shouldPlay) {
        playingIntent.store(false, std::memory_order_release);
        runGeneration.fetch_add(1, std::memory_order_acq_rel);
        playing.store(false, std::memory_order_release);
        countingIn.store(false, std::memory_order_release);
        publishCountInRemaining(0, 0);
        return;
    }

    if (getLoop().enabled) wrapPositionIntoLoop();

    const int bars = std::clamp(countInBars.load(std::memory_order_acquire), 0, maxCountInBars);
    const TimeSignatureState signature = getTimeSignature();

    if (bars > 0) {
        const int totalBeats = bars * std::max(1, signature.numerator);

        playing.store(false, std::memory_order_release);
        countingIn.store(true, std::memory_order_release);
        publishCountInRemaining(totalBeats, bars);
    } else {
        playing.store(true, std::memory_order_release);
        countingIn.store(false, std::memory_order_release);
        publishCountInRemaining(0, 0);
    }

    runGeneration.fetch_add(1, std::memory_order_acq_rel);
    playingIntent.store(true, std::memory_order_release);
}

bool Transport::isPlaying() const noexcept { return playing.load(std::memory_order_acquire); }

bool Transport::isCountingIn() const noexcept { return countingIn.load(std::memory_order_acquire); }

bool Transport::isRunning() const noexcept { return isPlaying() || isCountingIn(); }

void Transport::setBpm(double newBpm) noexcept {
    if (!std::isfinite(newBpm)) return;

    bpm.store(clampBpm(newBpm), std::memory_order_relaxed);
    updatePositionSamplesFromPpq(ppq.load(std::memory_order_relaxed));
}

double Transport::getBpm() const noexcept { return bpm.load(std::memory_order_relaxed); }

void Transport::setPpq(double newPpq) noexcept {
    double position = std::isfinite(newPpq) && newPpq > 0.0 ? newPpq : 0.0;
    const LoopState loopState = getLoop();
    position = wrapPpqIntoLoop(position, loopState);

    ppq.store(position, std::memory_order_relaxed);
    updatePositionSamplesFromPpq(position);
}

void Transport::setPositionSamples(std::int64_t newPositionSamples) noexcept {
    const auto position = newPositionSamples > 0 ? newPositionSamples : 0;
    const double rate = sampleRate.load(std::memory_order_relaxed);
    const double tempo = bpm.load(std::memory_order_relaxed);

    if (!(rate > 0.0) || !(tempo > 0.0)) {
        positionSamples.store(position, std::memory_order_relaxed);
        return;
    }

    const double unwrappedPpq = static_cast<double>(position) * tempo / (60.0 * rate);
    const LoopState loopState = getLoop();
    const double wrappedPpq = wrapPpqIntoLoop(unwrappedPpq, loopState);

    if (std::abs(wrappedPpq - unwrappedPpq) > positionEpsilon) {
        ppq.store(wrappedPpq, std::memory_order_relaxed);
        updatePositionSamplesFromPpq(wrappedPpq);
        return;
    }

    positionSamples.store(position, std::memory_order_relaxed);
    ppq.store(wrappedPpq, std::memory_order_relaxed);
}

double Transport::getPpq() const noexcept { return ppq.load(std::memory_order_relaxed); }

std::int64_t Transport::getPositionSamples() const noexcept {
    return positionSamples.load(std::memory_order_relaxed);
}

double Transport::getSampleRate() const noexcept {
    return sampleRate.load(std::memory_order_relaxed);
}

int Transport::getMaximumBlockSize() const noexcept {
    return maximumBlockSize.load(std::memory_order_relaxed);
}

double Transport::getSamplesPerQuarterNote() const noexcept {
    const double rate = sampleRate.load(std::memory_order_relaxed);
    const double tempo = bpm.load(std::memory_order_relaxed);

    return rate > 0.0 && tempo > 0.0 ? 60.0 * rate / tempo : 0.0;
}

double Transport::getPpqAtSampleOffset(int offsetSamples) const noexcept {
    double current = ppq.load(std::memory_order_relaxed);

    if (offsetSamples <= 0 || !playing.load(std::memory_order_acquire)) return current;

    const double rate = sampleRate.load(std::memory_order_relaxed);
    const double tempo = bpm.load(std::memory_order_relaxed);

    if (!(rate > 0.0) || !(tempo > 0.0)) return current;

    const LoopState loopState = getLoop();
    const double quarterNotesPerFrame = tempo / (60.0 * rate);

    if (loopState.enabled) {
        current = wrapPpqIntoLoop(current, loopState);
        return wrapPpqIntoLoop(current + static_cast<double>(offsetSamples) * quarterNotesPerFrame,
                               loopState);
    }

    return current + static_cast<double>(offsetSamples) * quarterNotesPerFrame;
}

void Transport::setLoop(const LoopState& newLoop) noexcept {
    LoopState next = newLoop;
    next.startTick = clampTimelineTick(next.startTick);
    next.endTick = clampTimelineTick(next.endTick);

    if (!validLoop(next)) return;

    loopEnabled.store(false, std::memory_order_release);
    loopStartTick.store(next.startTick, std::memory_order_relaxed);
    loopEndTick.store(next.endTick, std::memory_order_relaxed);

    if (next.enabled) loopEnabled.store(true, std::memory_order_release);

    if (next.enabled) wrapPositionIntoLoop();
}

Transport::LoopState Transport::getLoop() const noexcept {
    LoopState result;
    result.enabled = loopEnabled.load(std::memory_order_acquire);
    result.startTick = loopStartTick.load(std::memory_order_relaxed);
    result.endTick = loopEndTick.load(std::memory_order_relaxed);
    return result;
}

void Transport::setTimeSignature(int numerator, int denominator) noexcept {
    if (!transportTiming::isValidTimeSignature(numerator, denominator)) return;

    timeSignatureNumerator.store(numerator, std::memory_order_relaxed);
    timeSignatureDenominator.store(denominator, std::memory_order_relaxed);
}

Transport::TimeSignatureState Transport::getTimeSignature() const noexcept {
    TimeSignatureState result;
    result.numerator = timeSignatureNumerator.load(std::memory_order_relaxed);
    result.denominator = timeSignatureDenominator.load(std::memory_order_relaxed);
    return result;
}

void Transport::setMetronome(bool enabled) noexcept {
    metronomeEnabled.store(enabled, std::memory_order_relaxed);
}

bool Transport::isMetronomeEnabled() const noexcept {
    return metronomeEnabled.load(std::memory_order_relaxed);
}

void Transport::setCountInBars(int bars) noexcept {
    countInBars.store(std::clamp(bars, 0, maxCountInBars), std::memory_order_relaxed);
}

int Transport::getCountInBars() const noexcept {
    return countInBars.load(std::memory_order_relaxed);
}

double Transport::tapAt(double timestampSeconds) noexcept {
    const double estimate = tapTempo.tapAt(timestampSeconds);

    if (std::isfinite(timestampSeconds) && estimate > 0.0 &&
        syncSource.load(std::memory_order_relaxed) == SyncSource::internal) {
        bpm.store(clampBpm(estimate), std::memory_order_relaxed);
        updatePositionSamplesFromPpq(ppq.load(std::memory_order_relaxed));
    }

    return estimate;
}

double Transport::tap() noexcept {
    const double estimate = tapTempo.tap();

    if (estimate > 0.0 && syncSource.load(std::memory_order_relaxed) == SyncSource::internal) {
        bpm.store(clampBpm(estimate), std::memory_order_relaxed);
        updatePositionSamplesFromPpq(ppq.load(std::memory_order_relaxed));
    }

    return estimate;
}

void Transport::resetTapTempo() noexcept { tapTempo.reset(); }

double Transport::getTapTempoBpm() const noexcept { return tapTempo.getBpm(); }

void Transport::setSyncSource(SyncSource newSource) noexcept {
    syncSource.store(newSource, std::memory_order_relaxed);

    if (newSource == SyncSource::internal)
        externalClockLocked.store(false, std::memory_order_relaxed);
}

Transport::SyncSource Transport::getSyncSource() const noexcept {
    return syncSource.load(std::memory_order_relaxed);
}

bool Transport::applyExternalSync(const ExternalSync& sync) noexcept {
    if (syncSource.load(std::memory_order_relaxed) != SyncSource::external) return false;

    externalClockLocked.store(sync.locked, std::memory_order_relaxed);

    if (!sync.locked) {
        playingIntent.store(false, std::memory_order_release);
        playing.store(false, std::memory_order_release);
        countingIn.store(false, std::memory_order_release);
        return true;
    }

    if (std::isfinite(sync.bpm)) bpm.store(clampBpm(sync.bpm), std::memory_order_relaxed);

    playingIntent.store(sync.playing, std::memory_order_release);
    playing.store(sync.playing, std::memory_order_release);
    countingIn.store(false, std::memory_order_release);
    publishCountInRemaining(0, 0);
    ppq.store(std::isfinite(sync.ppq) && sync.ppq > 0.0 ? sync.ppq : 0.0,
              std::memory_order_relaxed);
    positionSamples.store(sync.positionSamples > 0 ? sync.positionSamples : 0,
                          std::memory_order_relaxed);

    return true;
}

bool Transport::isExternalClockLocked() const noexcept {
    return externalClockLocked.load(std::memory_order_relaxed);
}

Transport::Snapshot Transport::snapshot() const noexcept {
    Snapshot result;

    result.playing = playing.load(std::memory_order_acquire);
    result.bpm = bpm.load(std::memory_order_relaxed);
    result.ppq = ppq.load(std::memory_order_relaxed);
    result.positionSamples = positionSamples.load(std::memory_order_relaxed);
    result.positionTicks =
        static_cast<std::int64_t>(std::llround(result.ppq * ppqTicksPerQuarterNote));

    result.sampleRate = sampleRate.load(std::memory_order_relaxed);
    result.maximumBlockSize = maximumBlockSize.load(std::memory_order_relaxed);

    result.syncSource = syncSource.load(std::memory_order_relaxed);
    result.externalClockLocked = externalClockLocked.load(std::memory_order_relaxed);

    result.tapTempoBpm = tapTempo.getBpm();

    result.loop = getLoop();
    result.timeSignature = getTimeSignature();
    result.metronome = isMetronomeEnabled();
    result.countInBars = getCountInBars();
    result.countingIn = countingIn.load(std::memory_order_acquire);
    result.countInBarsRemaining = countInBarsRemaining.load(std::memory_order_relaxed);
    result.countInBeatsRemaining = countInBeatsRemaining.load(std::memory_order_relaxed);
    result.bar = transportTiming::barAtPpq(result.ppq, result.timeSignature.numerator,
                                           result.timeSignature.denominator);
    result.beat = transportTiming::beatAtPpq(result.ppq, result.timeSignature.numerator,
                                             result.timeSignature.denominator);
    result.sixteenth = transportTiming::sixteenthAtPpq(result.ppq, result.timeSignature.numerator,
                                                       result.timeSignature.denominator);

    return result;
}

}  // namespace AudioEngine
