#pragma once

#include <juce_dsp/juce_dsp.h>

#include <array>
#include <atomic>
#include <cstdint>
#include <thread>
#include <vector>

namespace ihub::dsp {

class SpectrumAnalyzer final {
public:
    static constexpr int binCount = 64;
    static constexpr float minFrequencyHz = 20.0f;
    static constexpr float maxFrequencyHz = 20000.0f;
    static constexpr float floorDb = -90.0f;

    SpectrumAnalyzer();
    ~SpectrumAnalyzer();

    SpectrumAnalyzer(const SpectrumAnalyzer&) = delete;
    SpectrumAnalyzer& operator=(const SpectrumAnalyzer&) = delete;

    void prepare(double sampleRate);
    void releaseResources();
    void reset();

    void pushBlock(const juce::AudioBuffer<float>& buffer) noexcept;
    void readBins(std::vector<float>& destination) const;

private:
    static constexpr int fftOrder = 11;
    static constexpr int fftSize = 1 << fftOrder;
    static constexpr int hopSize = 512;
    static constexpr int fifoCapacity = 8192;
    static constexpr int fifoMask = fifoCapacity - 1;

    void startWorker();
    void stopWorker();
    void workerLoop();
    void resetWorkerState() noexcept;
    void processSample(float sample) noexcept;
    void analyse() noexcept;

    double sampleRate = 48000.0;
    bool prepared = false;
    juce::dsp::FFT fft{fftOrder};
    std::array<float, fftSize> window{};
    float windowSum = 1.0f;

    std::array<float, fftSize> history{};
    int historyWrite = 0;
    int hopCounter = 0;
    std::array<float, 2 * fftSize> fftData{};
    std::array<float, binCount> displayBins{};
    std::array<std::atomic<float>, binCount> publishedBins{};

    std::array<float, fifoCapacity> fifo{};
    std::atomic<std::uint32_t> fifoWrite{0};
    std::atomic<std::uint32_t> fifoRead{0};
    std::atomic<std::uint32_t> resetEpoch{0};
    std::atomic<bool> stopWorkerRequested{false};
    std::thread worker;
};

}  // namespace ihub::dsp
