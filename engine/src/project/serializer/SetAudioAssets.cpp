#include "project/serializer/SetAudioAssets.h"

#include "project/serializer/JsonFields.h"

#include <cmath>
#include <string>

namespace ihub::project::serializer {

using juce::var;

namespace {

constexpr int maximumAudioAssets = 1024;
constexpr std::size_t maximumPeaksPerAsset = 1'000'000;

juce::var peaksToVar(const std::vector<ihub::recording::WaveformPeak>& peaks) {
    juce::Array<var> array;

    for (const auto& peak : peaks) {
        auto item = makeObject();
        item.getDynamicObject()->setProperty("min", static_cast<double>(peak.minimum));
        item.getDynamicObject()->setProperty("max", static_cast<double>(peak.maximum));
        array.add(item);
    }

    return var(array);
}

bool parsePeaks(const var& value, const std::string& context,
                std::vector<ihub::recording::WaveformPeak>& destination, juce::String& error) {
    const auto* array = value.getArray();

    if (array == nullptr) {
        error = juce::String(context) + ": expected an array";
        return false;
    }

    if (static_cast<std::size_t>(array->size()) > maximumPeaksPerAsset) {
        error = juce::String(context) + ": too many waveform peak buckets";
        return false;
    }

    destination.clear();
    destination.reserve(static_cast<std::size_t>(array->size()));

    for (int index = 0; index < array->size(); ++index) {
        const auto& item = array->getReference(index);
        const auto itemContext = juce::String(context) + "[" + juce::String(index) + "]";

        if (!item.isObject()) {
            error = itemContext + ": expected an object";
            return false;
        }

        double minimum = 0.0;
        double maximum = 0.0;

        if (!readNumber(item, "min", itemContext, minimum, error) ||
            !readNumber(item, "max", itemContext, maximum, error))
            return false;

        ihub::recording::WaveformPeak peak;
        peak.minimum = static_cast<float>(minimum);
        peak.maximum = static_cast<float>(maximum);
        destination.push_back(peak);
    }

    return true;
}

}  // namespace

juce::var audioAssetsToVar(const std::vector<ihub::recording::AudioAssetRecord>& assets) {
    juce::Array<var> array;

    for (const auto& asset : assets) {
        auto item = makeObject();
        auto* object = item.getDynamicObject();
        object->setProperty("id", juce::String(asset.id));
        object->setProperty("trackId", juce::String(asset.trackId));
        object->setProperty("clipId", juce::String(asset.clipId));
        object->setProperty("format", juce::String(asset.format));
        object->setProperty("recordedSampleRate", asset.recordedSampleRate);
        object->setProperty("recordedBpm", asset.recordedBpm);
        object->setProperty("channels", asset.channels);
        object->setProperty("lengthSamples", static_cast<juce::int64>(asset.lengthSamples));
        object->setProperty("peakBucketFrames", asset.peakBucketFrames);
        object->setProperty("peaks", peaksToVar(asset.peaks));
        array.add(item);
    }

    return var(array);
}

bool parseAudioAssets(const var& root, SetFile& set, juce::String& error) {
    auto* setObject = root.getDynamicObject();

    if (setObject == nullptr) {
        error = "set.json is not a JSON object";
        return false;
    }

    const auto* assetsProperty = setObject->getProperties().getVarPointer("audioAssets");

    if (assetsProperty == nullptr) return true;

    const auto* array = assetsProperty->getArray();

    if (array == nullptr) {
        error = "set.audioAssets: expected an array";
        return false;
    }

    if (array->size() > maximumAudioAssets) {
        error = "set.audioAssets: at most " + juce::String(maximumAudioAssets) +
                " audio assets are allowed";
        return false;
    }

    for (int index = 0; index < array->size(); ++index) {
        const auto& value = array->getReference(index);
        const auto context = "set.audioAssets[" + juce::String(index) + "]";

        if (!value.isObject()) {
            error = context + ": expected an object";
            return false;
        }

        ihub::recording::AudioAssetRecord record;
        juce::int64 lengthSamples = 0;

        if (!readString(value, "id", context, record.id, error) ||
            !readString(value, "trackId", context, record.trackId, error, false) ||
            !readString(value, "clipId", context, record.clipId, error, false) ||
            !readString(value, "format", context, record.format, error, false) ||
            !readNumber(value, "recordedSampleRate", context, record.recordedSampleRate, error) ||
            !readNumber(value, "recordedBpm", context, record.recordedBpm, error) ||
            !readInteger(value, "channels", context, record.channels, 1, 2, error) ||
            !readInteger64(value, "lengthSamples", context, lengthSamples, error) ||
            !readInteger(value, "peakBucketFrames", context, record.peakBucketFrames, 1, 65536,
                         error))
            return false;

        if (lengthSamples < 0) {
            error = context + ": lengthSamples must be non-negative";
            return false;
        }

        record.lengthSamples = static_cast<std::int64_t>(lengthSamples);

        if (record.format.empty()) record.format = "wav-float32";

        const auto* peaksProperty =
            value.getDynamicObject()->getProperties().getVarPointer("peaks");

        if (peaksProperty != nullptr &&
            !parsePeaks(*peaksProperty, (context + ".peaks").toStdString(), record.peaks, error))
            return false;

        set.audioAssets.push_back(std::move(record));
    }

    return true;
}

}  // namespace ihub::project::serializer
