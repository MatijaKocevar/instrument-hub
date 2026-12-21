#include "AudioAssetLoader.h"

#include <juce_audio_formats/juce_audio_formats.h>

#include <algorithm>
#include <cmath>
#include <cstdint>
#include <memory>

namespace ihub::recording {

namespace {

void computePeaks(const ihub::media::AudioPcmBuffer& pcm, int bucketFrames,
                  std::vector<WaveformPeak>& peaks) {
    WaveformPeakAccumulator accumulator(std::max(1, bucketFrames), pcm.channels);

    for (int frame = 0; frame < pcm.frameCount; ++frame) {
        const float left = pcm.channelData(0)[frame];
        const float right = pcm.channels > 1 ? pcm.channelData(1)[frame] : left;
        accumulator.pushFrame(left, right);
    }

    peaks = accumulator.finish();
}

std::shared_ptr<ihub::media::AudioPcmBuffer> makePcm(const juce::AudioBuffer<float>& source,
                                                     double sourceRate, double targetRate) {
    auto pcm = std::make_shared<ihub::media::AudioPcmBuffer>();
    pcm->channels = source.getNumChannels();
    pcm->sampleRate = targetRate;

    const int sourceFrames = source.getNumSamples();
    const bool resample = std::abs(sourceRate - targetRate) > 0.5;

    if (!resample) {
        pcm->frameCount = sourceFrames;
        pcm->samples.resize(static_cast<std::size_t>(pcm->channels) *
                            static_cast<std::size_t>(pcm->frameCount));

        for (int channel = 0; channel < pcm->channels; ++channel)
            std::copy_n(source.getReadPointer(channel), sourceFrames,
                        pcm->samples.data() + static_cast<std::size_t>(channel) *
                                                  static_cast<std::size_t>(pcm->frameCount));

        return pcm;
    }

    const double ratio = sourceRate / targetRate;
    const auto outputFrames =
        std::max(1, static_cast<int>(std::llround(static_cast<double>(sourceFrames) / ratio)));
    pcm->frameCount = outputFrames;
    pcm->samples.resize(static_cast<std::size_t>(pcm->channels) *
                        static_cast<std::size_t>(pcm->frameCount));

    for (int channel = 0; channel < pcm->channels; ++channel) {
        const float* input = source.getReadPointer(channel);
        float* output = pcm->samples.data() + static_cast<std::size_t>(channel) *
                                                  static_cast<std::size_t>(pcm->frameCount);

        for (int frame = 0; frame < outputFrames; ++frame) {
            const double position = static_cast<double>(frame) * ratio;
            const auto index = static_cast<std::int64_t>(std::floor(position));
            const auto fraction = static_cast<float>(position - static_cast<double>(index));
            const float first = index >= 0 && index < sourceFrames ? input[index] : 0.0f;
            const float second =
                index + 1 >= 0 && index + 1 < sourceFrames ? input[index + 1] : first;
            output[frame] = first + (second - first) * fraction;
        }
    }

    return pcm;
}

}  // namespace

bool decodeAudioAsset(const AudioAssetDecodeRequest& request, AudioAssetDecodeResult& result,
                      std::string& error) {
    result = {};

    if (request.projectSampleRate <= 0.0 || !std::isfinite(request.projectSampleRate)) {
        error = "project sample rate is invalid";
        return false;
    }

    const juce::File file{juce::String(request.wavPath)};

    if (request.wavPath.empty() || !file.existsAsFile()) {
        error = "audio media file is missing: " + request.wavPath;
        return false;
    }

    juce::AudioFormatManager formats;
    formats.registerBasicFormats();
    std::unique_ptr<juce::AudioFormatReader> reader(formats.createReaderFor(file));

    if (reader == nullptr) {
        error = "could not decode WAV media: " + request.wavPath;
        return false;
    }

    const double sourceRate = reader->sampleRate;
    const auto sourceFrames = reader->lengthInSamples;
    const int sourceChannels = static_cast<int>(reader->numChannels);

    if (sourceFrames <= 0 || !std::isfinite(sourceRate) || sourceRate < 1000.0 ||
        sourceRate > 768000.0) {
        error = "WAV media has an invalid length or sample rate";
        return false;
    }

    if (sourceChannels < 1 || sourceChannels > 2) {
        error = "WAV media has " + std::to_string(sourceChannels) +
                " channels; only mono and stereo assets are supported";
        return false;
    }

    if (request.expectedChannels > 0 && request.expectedChannels != sourceChannels) {
        error = "WAV media channel count " + std::to_string(sourceChannels) +
                " does not match metadata (" + std::to_string(request.expectedChannels) + ")";
        return false;
    }

    if (request.expectedSampleRate > 0.0 &&
        std::abs(request.expectedSampleRate - sourceRate) > 0.5) {
        error = "WAV media sample rate does not match metadata";
        return false;
    }

    if (request.expectedFrames > 0 && request.expectedFrames != sourceFrames) {
        error = "WAV media frame count does not match metadata";
        return false;
    }

    const auto sourceBytes = static_cast<std::uint64_t>(sourceFrames) *
                             static_cast<std::uint64_t>(sourceChannels) * sizeof(float);

    if (sourceBytes > ihub::media::maximumDecodedAssetBytes) {
        error = "audio asset " + request.assetId + " exceeds the 256 MiB decoded audio budget";
        return false;
    }

    const double ratio = request.projectSampleRate / sourceRate;
    const auto outputFramesDouble = static_cast<double>(sourceFrames) * ratio;
    const auto outputFrames =
        std::max<std::int64_t>(1, static_cast<std::int64_t>(std::llround(outputFramesDouble)));

    if (static_cast<std::uint64_t>(outputFrames) * static_cast<std::uint64_t>(sourceChannels) *
            sizeof(float) >
        ihub::media::maximumDecodedAssetBytes) {
        error = "audio asset " + request.assetId + " exceeds the 256 MiB decoded audio budget";
        return false;
    }

    juce::AudioBuffer<float> decoded(sourceChannels, static_cast<int>(sourceFrames));
    decoded.clear();

    if (!reader->read(&decoded, 0, static_cast<int>(sourceFrames), 0, true, true)) {
        error = "could not read WAV media frames: " + request.wavPath;
        return false;
    }

    result.pcm = makePcm(decoded, sourceRate, request.projectSampleRate);
    result.sourceSampleRate = sourceRate;
    result.sourceChannels = sourceChannels;
    result.sourceFrames = sourceFrames;

    if (!request.existingPeaks.empty()) {
        result.peaks = request.existingPeaks;
    } else {
        computePeaks(*result.pcm, request.peakBucketFrames, result.peaks);
    }

    error.clear();
    return true;
}

}  // namespace ihub::recording
