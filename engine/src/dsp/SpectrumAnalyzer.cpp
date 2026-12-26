#include "dsp/SpectrumAnalyzer.h"

#include <algorithm>
#include <chrono>
#include <cmath>

namespace ihub::dsp {

namespace {
constexpr double twoPi = 6.28318530717958647692;
constexpr float decayPerFrameDb = 2.0f;
}  // namespace

SpectrumAnalyzer::SpectrumAnalyzer() {
    for (auto& bin : publishedBins) bin.store(floorDb, std::memory_order_relaxed);
    displayBins.fill(floorDb);
}

SpectrumAnalyzer::~SpectrumAnalyzer() {
    stopWorker();
}

void SpectrumAnalyzer::prepare(double newSampleRate) {
    stopWorker();

    sampleRate = newSampleRate > 0.0 ? newSampleRate : 48000.0;
    windowSum = 0.0f;

    for (int i = 0; i < fftSize; ++i) {
        const auto windowValue =
            static_cast<float>(0.5 - 0.5 * std::cos(twoPi * static_cast<double>(i) /
                                                     static_cast<double>(fftSize - 1)));
        window[static_cast<std::size_t>(i)] = windowValue;
        windowSum += windowValue;
    }

    fifoWrite.store(0, std::memory_order_relaxed);
    fifoRead.store(0, std::memory_order_relaxed);
    resetEpoch.store(0, std::memory_order_release);
    resetWorkerState();

    for (auto& bin : publishedBins) bin.store(floorDb, std::memory_order_relaxed);

    prepared = true;
    startWorker();
}

void SpectrumAnalyzer::releaseResources() {
    prepared = false;
    stopWorker();
    resetWorkerState();
}

void SpectrumAnalyzer::reset() {
    resetEpoch.fetch_add(1, std::memory_order_release);

    for (auto& bin : publishedBins) bin.store(floorDb, std::memory_order_relaxed);
}

void SpectrumAnalyzer::startWorker() {
    stopWorkerRequested.store(false, std::memory_order_release);
    worker = std::thread([this] { workerLoop(); });
}

void SpectrumAnalyzer::stopWorker() {
    stopWorkerRequested.store(true, std::memory_order_release);

    if (worker.joinable()) worker.join();
}

void SpectrumAnalyzer::workerLoop() {
    auto epoch = resetEpoch.load(std::memory_order_acquire);

    while (!stopWorkerRequested.load(std::memory_order_acquire)) {
        const auto nextEpoch = resetEpoch.load(std::memory_order_acquire);

        if (nextEpoch != epoch) {
            epoch = nextEpoch;
            resetWorkerState();

            for (auto& bin : publishedBins) bin.store(floorDb, std::memory_order_relaxed);
        }

        const auto read = fifoRead.load(std::memory_order_relaxed);
        const auto write = fifoWrite.load(std::memory_order_acquire);

        if (read == write) {
            std::this_thread::sleep_for(std::chrono::milliseconds(1));
            continue;
        }

        const auto available = write - read;
        const auto count = std::min<std::uint32_t>(available, 512);

        for (std::uint32_t index = 0; index < count; ++index)
            processSample(fifo[(read + index) & fifoMask]);

        fifoRead.store(read + count, std::memory_order_release);
    }
}

void SpectrumAnalyzer::resetWorkerState() noexcept {
    history.fill(0.0f);
    historyWrite = 0;
    hopCounter = 0;
    fftData.fill(0.0f);
    displayBins.fill(floorDb);
}

void SpectrumAnalyzer::processSample(float sample) noexcept {
    history[static_cast<std::size_t>(historyWrite)] = sample;
    historyWrite = (historyWrite + 1) % fftSize;

    if (++hopCounter < hopSize) return;

    hopCounter = 0;
    analyse();
}

void SpectrumAnalyzer::analyse() noexcept {
    int read = historyWrite;

    for (int i = 0; i < fftSize; ++i) {
        fftData[static_cast<std::size_t>(i)] =
            history[static_cast<std::size_t>(read)] * window[static_cast<std::size_t>(i)];
        read = (read + 1) % fftSize;
    }

    for (int i = fftSize; i < 2 * fftSize; ++i) fftData[static_cast<std::size_t>(i)] = 0.0f;

    fft.performFrequencyOnlyForwardTransform(fftData.data(), true);

    std::array<float, binCount> nextBins{};
    nextBins.fill(floorDb);

    const float logRange = std::log(maxFrequencyHz / minFrequencyHz);
    const float binScale = static_cast<float>(binCount - 1) / logRange;
    const float amplitudeScale = 2.0f / juce::jmax(1.0f, windowSum);

    for (int k = 1; k < fftSize / 2; ++k) {
        const auto frequency =
            static_cast<float>(static_cast<double>(k) * sampleRate / static_cast<double>(fftSize));

        if (frequency < minFrequencyHz || frequency > maxFrequencyHz) continue;

        const auto position =
            static_cast<int>(std::lround(std::log(frequency / minFrequencyHz) * binScale));

        if (position < 0 || position >= binCount) continue;

        const auto amplitude =
            fftData[static_cast<std::size_t>(k)] * amplitudeScale;

        if (!std::isfinite(amplitude) || amplitude <= 1.0e-7f) continue;

        const auto db = juce::jlimit(
            floorDb, 0.0f,
            static_cast<float>(20.0 * std::log10(static_cast<double>(amplitude))));

        auto& slot = nextBins[static_cast<std::size_t>(position)];
        slot = juce::jmax(slot, db);
    }

    for (int i = 0; i < binCount; ++i) {
        const auto index = static_cast<std::size_t>(i);
        const auto target = nextBins[index];
        const auto decayed = juce::jmax(floorDb, displayBins[index] - decayPerFrameDb);
        displayBins[index] = juce::jmax(target, decayed);
        publishedBins[index].store(displayBins[index], std::memory_order_relaxed);
    }
}

void SpectrumAnalyzer::pushBlock(const juce::AudioBuffer<float>& buffer) noexcept {
    if (!prepared) return;

    const int samples = buffer.getNumSamples();
    const int channels = buffer.getNumChannels();

    if (samples <= 0 || channels <= 0) return;

    const auto* left = buffer.getReadPointer(0);
    const auto* right = channels > 1 ? buffer.getReadPointer(1) : nullptr;
    const auto read = fifoRead.load(std::memory_order_acquire);
    auto write = fifoWrite.load(std::memory_order_relaxed);

    for (int i = 0; i < samples; ++i) {
        if (write - read >= static_cast<std::uint32_t>(fifoCapacity)) continue;

        const auto sample = right != nullptr ? 0.5f * (left[i] + right[i]) : left[i];
        fifo[write & fifoMask] = sample;
        ++write;
    }

    fifoWrite.store(write, std::memory_order_release);
}

void SpectrumAnalyzer::readBins(std::vector<float>& destination) const {
    destination.resize(static_cast<std::size_t>(binCount));

    for (int i = 0; i < binCount; ++i)
        destination[static_cast<std::size_t>(i)] =
            publishedBins[static_cast<std::size_t>(i)].load(std::memory_order_relaxed);
}

}  // namespace ihub::dsp
