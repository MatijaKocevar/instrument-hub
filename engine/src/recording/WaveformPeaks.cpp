#include "WaveformPeaks.h"

#include <juce_core/juce_core.h>

#include <algorithm>
#include <cmath>
#include <cstdio>

namespace ihub::recording {

WaveformPeakAccumulator::WaveformPeakAccumulator(int newBucketFrames, int newChannels)
    : bucketFrames(std::max(1, newBucketFrames)), channels(std::clamp(newChannels, 1, 2)) {}

void WaveformPeakAccumulator::reset() noexcept {
    framesInBucket = 0;
    hasValue = false;
    bucketMinimum = 0.0f;
    bucketMaximum = 0.0f;
    buckets.clear();
}

void WaveformPeakAccumulator::pushFrame(float left, float right) noexcept {
    const float low = channels > 1 ? std::min(left, right) : left;
    const float high = channels > 1 ? std::max(left, right) : left;

    if (!hasValue) {
        bucketMinimum = low;
        bucketMaximum = high;
        hasValue = true;
    } else {
        bucketMinimum = std::min(bucketMinimum, low);
        bucketMaximum = std::max(bucketMaximum, high);
    }

    ++framesInBucket;

    if (framesInBucket >= bucketFrames) flushBucket();
}

void WaveformPeakAccumulator::flushBucket() noexcept {
    if (!hasValue) {
        framesInBucket = 0;
        return;
    }

    buckets.push_back(WaveformPeak{bucketMinimum, bucketMaximum});
    framesInBucket = 0;
    hasValue = false;
    bucketMinimum = 0.0f;
    bucketMaximum = 0.0f;
}

std::vector<WaveformPeak> WaveformPeakAccumulator::finish() {
    if (hasValue) flushBucket();
    return buckets;
}

bool writePeaksFile(const std::string& path, int bucketFrames, int channels,
                    const std::vector<WaveformPeak>& peaks, std::string& error) {
    auto root = juce::var(new juce::DynamicObject());
    auto* object = root.getDynamicObject();
    object->setProperty("bucketFrames", bucketFrames);
    object->setProperty("channels", channels);

    juce::Array<juce::var> entries;

    for (const auto& peak : peaks) {
        juce::Array<juce::var> pair;
        pair.add(static_cast<double>(peak.minimum));
        pair.add(static_cast<double>(peak.maximum));
        entries.add(juce::var(pair));
    }

    object->setProperty("peaks", juce::var(entries));

    const auto text = juce::JSON::toString(root, false);
    const auto temporary = juce::File(juce::String(path) + ".tmp");

    if (!temporary.replaceWithText(text)) {
        error = "could not write waveform peaks file: " + path;
        return false;
    }

    if (std::rename(temporary.getFullPathName().toRawUTF8(), path.c_str()) != 0) {
        error = "could not move waveform peaks file: " + path;
        temporary.deleteFile();
        return false;
    }

    return true;
}

bool readPeaksFile(const std::string& path, int& bucketFrames, int& channels,
                   std::vector<WaveformPeak>& peaks, std::string& error) {
    const auto text = juce::File(juce::String(path)).loadFileAsString();

    if (text.isEmpty()) {
        error = "waveform peaks file is missing or empty: " + path;
        return false;
    }

    const auto parsed = juce::JSON::parse(text);

    if (!parsed.isObject()) {
        error = "waveform peaks file is invalid: " + path;
        return false;
    }

    const auto* object = parsed.getDynamicObject();
    bucketFrames = static_cast<int>(object->getProperty("bucketFrames"));
    channels = static_cast<int>(object->getProperty("channels"));

    const auto* array = object->getProperty("peaks").getArray();

    if (array == nullptr) {
        error = "waveform peaks file has no peaks array: " + path;
        return false;
    }

    peaks.clear();
    peaks.reserve(static_cast<std::size_t>(array->size()));

    for (const auto& item : *array) {
        const auto* pair = item.getArray();

        if (pair == nullptr || pair->size() < 2) continue;

        WaveformPeak peak;
        peak.minimum = static_cast<float>(static_cast<double>(pair->getReference(0)));
        peak.maximum = static_cast<float>(static_cast<double>(pair->getReference(1)));
        peaks.push_back(peak);
    }

    return true;
}

}  // namespace ihub::recording
