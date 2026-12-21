#include "ArrangementAudioClipReader.h"

#include "ArrangementMidiScheduler.h"

#include <algorithm>
#include <cmath>

namespace AudioEngine {

namespace {
constexpr double boundaryEpsilon = 1.0e-9;
}

void ArrangementAudioClipReader::prepare(int newSlotIndex, double newSampleRate,
                                         int newMaxChannels) noexcept {
    slotIndex = newSlotIndex;
    engineSampleRate = newSampleRate > 0.0 ? newSampleRate : 48000.0;
    maxChannels = std::max(1, newMaxChannels);
    reset();
}

void ArrangementAudioClipReader::reset() noexcept {
    track = nullptr;
    segmentCount = 0;
    ticksPerSample = 0.0;
    samplesPerBlock = 0;
    blockProduced = false;
    sounding.store(false, std::memory_order_release);
}

void ArrangementAudioClipReader::beginBlock(const Transport::BlockTimeline& timeline,
                                            const ihub::arrangement::PlaybackSnapshot* snapshot,
                                            bool arrangementActive, std::uint64_t readyMask,
                                            bool slotPlaybackMuted) noexcept {
    blockProduced = false;
    track = nullptr;
    segmentCount = 0;
    ticksPerSample = timeline.ticksPerSample;
    samplesPerBlock = 0;

    if (!arrangementActive || slotPlaybackMuted || slotIndex < 0 ||
        slotIndex >= ArrangementMidiScheduler::maximumSlots) {
        sounding.store(false, std::memory_order_release);
        return;
    }

    const auto bit = std::uint64_t{1} << static_cast<unsigned>(slotIndex);

    if ((readyMask & bit) == 0 || snapshot == nullptr || !timeline.playing ||
        timeline.segmentCount <= 0 || ticksPerSample <= 0.0 ||
        slotIndex >= static_cast<int>(snapshot->tracks.size())) {
        sounding.store(false, std::memory_order_release);
        return;
    }

    const auto& candidate = snapshot->tracks[static_cast<std::size_t>(slotIndex)];

    if (candidate.audioClips.empty()) {
        sounding.store(false, std::memory_order_release);
        return;
    }

    track = &candidate;

    const int count = std::min(timeline.segmentCount, Transport::BlockTimeline::maximumSegments);

    for (int index = 0; index < count; ++index) {
        const auto& source = timeline.segments[index];

        if (source.endSample <= source.startSample) continue;

        auto& segment = segments[segmentCount++];
        segment.startSample = source.startSample;
        segment.endSample = source.endSample;
        segment.startTick = source.startTick;
        samplesPerBlock = std::max(samplesPerBlock, source.endSample);
    }

    if (segmentCount == 0) track = nullptr;

    sounding.store(false, std::memory_order_release);
}

bool ArrangementAudioClipReader::isSounding() const noexcept {
    return sounding.load(std::memory_order_acquire);
}

void ArrangementAudioClipReader::mixInto(juce::AudioBuffer<float>& buffer,
                                         int numSamples) noexcept {
    if (track == nullptr || segmentCount <= 0 || ticksPerSample <= 0.0) {
        sounding.store(false, std::memory_order_release);
        return;
    }

    const int limitSamples = std::min({
        numSamples,
        buffer.getNumSamples(),
        samplesPerBlock,
    });

    if (limitSamples <= 0) return;

    for (const auto& clip : track->audioClips) mixClip(clip, buffer, limitSamples);

    sounding.store(blockProduced, std::memory_order_release);
}

void ArrangementAudioClipReader::mixClip(const ihub::arrangement::PlaybackAudioClip& clip,
                                         juce::AudioBuffer<float>& buffer,
                                         int numSamples) noexcept {
    const auto* pcm = clip.pcm.get();

    if (pcm == nullptr || pcm->frameCount <= 0 || pcm->channels < 1 || pcm->channels > 2) return;
    if (pcm->sampleRate <= 0.0 || clip.recordedSampleRate <= 0.0 || clip.recordedBpm <= 0.0) return;
    if (clip.lengthTicks <= 0 || clip.lengthSamples <= 0) return;

    const double nativeSamplesPerTick = clip.recordedSampleRate * 60.0 / (clip.recordedBpm * 960.0);
    const double bufferScale = pcm->sampleRate / clip.recordedSampleRate;
    const double sourceEndBuffer = std::min(
        static_cast<double>(pcm->frameCount),
        (static_cast<double>(clip.sourceOffsetSamples) + static_cast<double>(clip.lengthSamples)) *
            bufferScale);
    const double sourceTicks = static_cast<double>(clip.lengthSamples) / nativeSamplesPerTick;
    const double effectiveLengthTicks =
        std::min(static_cast<double>(clip.lengthTicks), sourceTicks);
    const double clipStartTick = static_cast<double>(clip.startTick);
    const double clipEndTick = clipStartTick + effectiveLengthTicks;
    const double clipLengthTicks = static_cast<double>(clip.lengthTicks);

    if (sourceEndBuffer <= 0.0 || effectiveLengthTicks <= 0.0) return;

    const float* pcmLeft = pcm->channelData(0);
    const float* pcmRight = pcm->channels > 1 ? pcm->channelData(1) : pcmLeft;
    const int pcmFrames = pcm->frameCount;
    const int bufferChannels = std::min({buffer.getNumChannels(), maxChannels, 2});
    const double step = ticksPerSample * nativeSamplesPerTick * bufferScale;

    if (bufferChannels <= 0 || step <= 0.0) return;

    for (int segIndex = 0; segIndex < segmentCount; ++segIndex) {
        const auto& segment = segments[segIndex];
        const int segmentLength = std::min(segment.endSample, numSamples) - segment.startSample;

        if (segmentLength <= 0) continue;

        const double segmentStartTick = segment.startTick;
        const double segmentEndTick =
            segmentStartTick + static_cast<double>(segmentLength) * ticksPerSample;

        if (segmentEndTick <= clipStartTick || segmentStartTick >= clipEndTick) continue;

        const double startRelative = (clipStartTick - segmentStartTick) / ticksPerSample;
        const double endRelative = (clipEndTick - segmentStartTick) / ticksPerSample;

        int first =
            startRelative > 0.0 ? static_cast<int>(std::ceil(startRelative - boundaryEpsilon)) : 0;
        int endExclusive = static_cast<int>(std::ceil(endRelative - boundaryEpsilon));
        first = std::clamp(first, 0, segmentLength);
        endExclusive = std::clamp(endExclusive, 0, segmentLength);

        if (endExclusive <= first) continue;

        const int count = endExclusive - first;
        const double firstClipTick =
            segmentStartTick + static_cast<double>(first) * ticksPerSample - clipStartTick;
        double bufferPos =
            (static_cast<double>(clip.sourceOffsetSamples) + firstClipTick * nativeSamplesPerTick) *
            bufferScale;

        if (bufferPos < 0.0 || bufferPos >= sourceEndBuffer) continue;

        const int outputStart = segment.startSample + first;
        float* outLeft = buffer.getWritePointer(0);
        float* outRight = bufferChannels > 1 ? buffer.getWritePointer(1) : outLeft;

        bool wrote = false;

        for (int index = 0; index < count; ++index) {
            if (bufferPos >= sourceEndBuffer || bufferPos < 0.0) break;

            const auto sampleIndex = static_cast<std::int64_t>(std::floor(bufferPos));
            const float fraction = static_cast<float>(bufferPos - static_cast<double>(sampleIndex));

            if (sampleIndex < 0) {
                bufferPos += step;
                continue;
            }

            if (sampleIndex >= pcmFrames) break;

            const double clipTick = firstClipTick + static_cast<double>(index) * ticksPerSample;
            double fadeGain = 1.0;

            if (clip.fadeInTicks > 0.0) {
                const double fade = clipTick / clip.fadeInTicks;
                if (fade <= 0.0)
                    fadeGain = 0.0;
                else if (fade < 1.0)
                    fadeGain *= fade;
            }

            if (clip.fadeOutTicks > 0.0) {
                const double fade = (clipLengthTicks - clipTick) / clip.fadeOutTicks;
                if (fade <= 0.0)
                    fadeGain = 0.0;
                else if (fade < 1.0)
                    fadeGain *= fade;
            }

            const double gain = static_cast<double>(clip.linearGain) * fadeGain;

            if (gain > 0.0) {
                const auto nextIndex = sampleIndex + 1;
                const bool hasNext =
                    nextIndex < pcmFrames && static_cast<double>(nextIndex) < sourceEndBuffer;

                const float left0 = pcmLeft[sampleIndex];
                const float left1 = hasNext ? pcmLeft[nextIndex] : left0;
                const float left = left0 + (left1 - left0) * fraction;

                const float right0 = pcmRight[sampleIndex];
                const float right1 = hasNext ? pcmRight[nextIndex] : right0;
                const float right = right0 + (right1 - right0) * fraction;

                const float gainFloat = static_cast<float>(gain);
                const int out = outputStart + index;

                if (bufferChannels > 1) {
                    outLeft[out] += left * gainFloat;
                    outRight[out] += right * gainFloat;
                } else {
                    outLeft[out] += (left + right) * 0.5f * gainFloat;
                }

                wrote = true;
            }

            bufferPos += step;
        }

        if (wrote) blockProduced = true;
    }
}

}  // namespace AudioEngine
