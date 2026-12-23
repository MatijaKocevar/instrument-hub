#include "audio/DeviceManager.h"

#include <utility>

namespace AudioEngine {
namespace {
juce::String typeDescription(const juce::String& typeName) {
    if (typeName == "JACK") return "JACK audio device";

    return typeName + " audio device";
}

void fillChannelInfo(DeviceInfo& info, juce::AudioIODevice& device) {
    info.inputChannelNames = device.getInputChannelNames();
    info.outputChannelNames = device.getOutputChannelNames();
    info.inputChannelMask.setRange(0, info.inputChannelNames.size(), true);
    info.outputChannelMask.setRange(0, info.outputChannelNames.size(), true);
    info.sampleRates = device.getAvailableSampleRates();
    info.bufferSizes = device.getAvailableBufferSizes();
}

juce::String jackDisplayName(const juce::String& rawName, const juce::StringArray& inputNames,
                             const juce::StringArray& outputNames) {
    const int dash = rawName.lastIndexOfChar('-');

    if (dash <= 0 || dash == rawName.length() - 1) return rawName;

    const auto suffix = rawName.substring(dash + 1);

    if (!suffix.containsOnly("0123456789")) return rawName;

    const auto base = rawName.substring(0, dash);

    if (base.isEmpty()) return rawName;

    if (inputNames.contains(base) || outputNames.contains(base)) return base;

    return rawName;
}
}  // namespace

std::vector<DeviceInfo> DeviceManager::getTypeDevices() {
    std::vector<DeviceInfo> result;

    for (auto* type : deviceManager.getAvailableDeviceTypes()) {
        type->scanForDevices();

        const auto typeName = type->getTypeName();

        if (typeName == "ALSA") continue;

        const auto inputNames = type->getDeviceNames(true);
        const auto outputNames = type->getDeviceNames(false);

        juce::StringArray allNames(inputNames);

        for (const auto& name : outputNames) allNames.addIfNotAlreadyThere(name);

        juce::StringArray usedNames;

        for (const auto& name : allNames) {
            if (name.isEmpty() || !outputNames.contains(name)) continue;

            DeviceInfo info;
            info.typeName = typeName;
            info.juceName = name;
            info.name = typeName == "JACK" ? jackDisplayName(name, inputNames, outputNames) : name;
            info.description = typeDescription(typeName);
            info.hasInput = inputNames.contains(name);
            info.hasOutput = true;
            info.available = true;

            auto displayName = info.name;

            for (int suffix = 2; usedNames.contains(displayName); ++suffix)
                displayName = info.name + " (" + juce::String(suffix) + ")";

            info.name = displayName;
            usedNames.add(displayName);

            auto device = createRawDevice(typeName, name, info.hasInput ? name : juce::String());

            if (device != nullptr) fillChannelInfo(info, *device);

            result.push_back(std::move(info));
        }
    }

    return result;
}

}  // namespace AudioEngine
