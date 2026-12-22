#include "AudioTakeWriter.h"

#include "WavFloatWriter.h"

#include <algorithm>
#include <chrono>
#include <cmath>
#include <cstdint>
#include <limits>
#include <utility>

namespace ihub::recording {

namespace {

constexpr std::size_t readChunkFrames = 2048;
constexpr std::size_t flushFrames = 1024;
constexpr int wrapToleranceSamples = 4;

std::int64_t computeLengthTicks(std::int64_t samples, double sampleRate, double bpm) {
    if (samples <= 0 || sampleRate <= 0.0 || bpm <= 0.0) return 1;

    const double ticks = static_cast<double>(samples) / sampleRate * (bpm / 60.0) * 960.0;

    if (!std::isfinite(ticks) || ticks < 1.0) return 1;

    if (ticks >= static_cast<double>(std::numeric_limits<std::int64_t>::max() / 4))
        return std::numeric_limits<std::int64_t>::max() / 4;

    return static_cast<std::int64_t>(std::llround(ticks));
}

}  // namespace

AudioTakeWriter::AudioTakeWriter(AudioTakeSetup takeSetup, AudioCaptureRing* captureRing)
    : setup(std::move(takeSetup)), ring(captureRing) {
    result.setup = setup;
    currentStartTickValue.store(setup.clipStartTick, std::memory_order_relaxed);
}

AudioTakeWriter::~AudioTakeWriter() {
    if (worker.joinable()) {
        requestAbort();
        worker.join();
    }
}

bool AudioTakeWriter::start(std::string& error) {
    if (ring == nullptr || !ring->isAllocated()) {
        error = "audio capture ring is not prepared for track " + setup.trackId;
        return false;
    }

    if (worker.joinable()) {
        error = "audio take writer was already started";
        return false;
    }

    WavFloatWriter opener;
    std::string openError;

    if (!opener.open(setup.wavPath, setup.sampleRate, setup.channels, openError)) {
        error = openError;
        return false;
    }

    opener.close();
    worker = std::thread([this] { run(); });
    error.clear();
    return true;
}

void AudioTakeWriter::requestStop() noexcept {
    stopRequested.store(true, std::memory_order_release);
}

void AudioTakeWriter::requestAbort() noexcept {
    abortRequested.store(true, std::memory_order_release);
}

void AudioTakeWriter::join() {
    if (worker.joinable()) worker.join();
}

void AudioTakeWriter::publishProgress(std::int64_t captured, std::int64_t written, float level) {
    capturedFramesValue.store(captured, std::memory_order_relaxed);
    writtenFramesValue.store(written, std::memory_order_relaxed);
    levelValue.store(level, std::memory_order_relaxed);
}

void AudioTakeWriter::fail(const std::string& message) {
    result.success = false;
    result.error = message;
}

void AudioTakeWriter::run() noexcept {
    try {
        WavFloatWriter wav;
        std::string error;

        if (!wav.open(setup.wavPath, setup.sampleRate, setup.channels, error)) {
            fail(error);
            finished.store(true, std::memory_order_release);
            return;
        }

        WaveformPeakAccumulator peaks(setup.peakBucketFrames, setup.channels);
        std::vector<AudioCaptureFrame> frames(readChunkFrames);
        std::vector<float> pcm;
        pcm.reserve(readChunkFrames * static_cast<std::size_t>(std::max(1, setup.channels)) * 2);

        std::int64_t startTick = setup.clipStartTick;
        currentStartTickValue.store(startTick, std::memory_order_relaxed);
        int trimRemaining = std::max(0, setup.latencyTrimSamples);
        std::int64_t passCaptured = 0;
        std::int64_t passWritten = 0;
        std::uint64_t pcmFrames = 0;
        bool hasLastAnchor = false;
        std::int64_t lastAnchor = 0;
        bool graceDone = false;
        auto lastHeaderPatch = std::chrono::steady_clock::now();
        float chunkPeak = 0.0f;
        float maxPeak = 0.0f;

        const auto flushPcm = [&]() -> bool {
            if (pcmFrames == 0) return true;
            std::string writeError;

            if (!wav.writeInterleaved(pcm.data(), static_cast<std::size_t>(pcmFrames),
                                      writeError)) {
                fail(writeError);
                return false;
            }

            pcm.clear();
            pcmFrames = 0;
            const auto now = std::chrono::steady_clock::now();

            if (std::chrono::duration_cast<std::chrono::milliseconds>(now - lastHeaderPatch)
                    .count() >= 100) {
                if (!wav.patchHeader(writeError)) {
                    fail(writeError);
                    return false;
                }

                lastHeaderPatch = now;
            }

            return true;
        };

        for (;;) {
            if (abortRequested.load(std::memory_order_acquire)) {
                result.aborted = true;
                fail("recording was interrupted");
                (void)flushPcm();
                (void)wav.patchHeader(error);
                wav.close();
                finished.store(true, std::memory_order_release);
                return;
            }

            const bool stopping = stopRequested.load(std::memory_order_acquire);
            const std::size_t count = ring->read(frames.data(), frames.size());

            if (count > 0) {
                graceDone = false;
                chunkPeak = 0.0f;

                for (std::size_t index = 0; index < count; ++index) {
                    const auto& frame = frames[index];

                    if (setup.loopEnabled && setup.loopStartTick < setup.loopEndTick &&
                        hasLastAnchor &&
                        frame.transportSample + wrapToleranceSamples < lastAnchor) {
                        if (!flushPcm()) {
                            wav.close();
                            finished.store(true, std::memory_order_release);
                            return;
                        }

                        if (!wav.resetData(error)) {
                            fail(error);
                            wav.close();
                            finished.store(true, std::memory_order_release);
                            return;
                        }

                        peaks.reset();
                        startTick = setup.loopStartTick;
                        currentStartTickValue.store(startTick, std::memory_order_relaxed);
                        trimRemaining = std::max(0, setup.latencyTrimSamples);
                        passCaptured = 0;
                        passWritten = 0;
                        lastAnchor = frame.transportSample;
                        hasLastAnchor = true;
                    }

                    lastAnchor = frame.transportSample;
                    hasLastAnchor = true;
                    ++passCaptured;

                    if (trimRemaining > 0) {
                        --trimRemaining;
                        continue;
                    }

                    pcm.push_back(frame.left);

                    if (setup.channels > 1) pcm.push_back(frame.right);

                    peaks.pushFrame(frame.left, frame.right);
                    const float framePeak =
                        std::max(std::abs(frame.left), std::abs(frame.right));
                    chunkPeak = std::max(chunkPeak, framePeak);
                    maxPeak = std::max(maxPeak, framePeak);
                    ++passWritten;
                    ++pcmFrames;

                    if (pcmFrames >= flushFrames) {
                        if (!flushPcm()) {
                            wav.close();
                            finished.store(true, std::memory_order_release);
                            return;
                        }
                    }
                }

                publishProgress(passCaptured, passWritten, chunkPeak);
                droppedFramesValue.store(ring->droppedFrames(), std::memory_order_relaxed);
                glitchValue.store(ring->droppedFrames() > 0, std::memory_order_relaxed);
                continue;
            }

            if (stopping) {
                if (!graceDone) {
                    graceDone = true;
                    std::this_thread::sleep_for(std::chrono::milliseconds(12));
                    continue;
                }

                break;
            }

            publishProgress(passCaptured, passWritten,
                            levelValue.load(std::memory_order_relaxed) * 0.85f);
            std::this_thread::sleep_for(std::chrono::milliseconds(2));
        }

        if (!flushPcm()) {
            wav.close();
            finished.store(true, std::memory_order_release);
            return;
        }

        result.setup = setup;
        result.startTick = startTick;
        result.framesCaptured = passCaptured;
        result.droppedFrames = ring->droppedFrames();
        result.glitch = result.droppedFrames > 0;
        result.peakLevel = maxPeak;

        if (passCaptured == 0) {
            result.emptyTake = true;
            result.success = true;
            result.lengthSamples = 0;
            result.lengthTicks = 0;
            (void)wav.patchHeader(error);
            wav.close();
            finished.store(true, std::memory_order_release);
            return;
        }

        if (passWritten == 0) {
            fail("recorded audio is shorter than the latency compensation trim (" +
                 std::to_string(passCaptured) + " frames captured, " +
                 std::to_string(std::max(0, setup.latencyTrimSamples)) + " trimmed)");
            wav.close();
            finished.store(true, std::memory_order_release);
            return;
        }

        result.peaks = peaks.finish();

        if (!writePeaksFile(setup.peaksPath, setup.peakBucketFrames, setup.channels, result.peaks,
                            error)) {
            fail(error);
            wav.close();
            finished.store(true, std::memory_order_release);
            return;
        }

        if (!wav.patchHeader(error)) {
            fail(error);
            wav.close();
            finished.store(true, std::memory_order_release);
            return;
        }

        wav.close();
        result.lengthSamples = passWritten;
        result.lengthTicks = computeLengthTicks(passWritten, setup.sampleRate, setup.bpm);
        result.success = true;
        result.error.clear();
        capturedFramesValue.store(passCaptured, std::memory_order_relaxed);
        writtenFramesValue.store(passWritten, std::memory_order_relaxed);
        finished.store(true, std::memory_order_release);
    } catch (const std::exception& exception) {
        fail(std::string("audio take writer failed: ") + exception.what());
        finished.store(true, std::memory_order_release);
    } catch (...) {
        fail("audio take writer failed");
        finished.store(true, std::memory_order_release);
    }
}

}  // namespace ihub::recording
