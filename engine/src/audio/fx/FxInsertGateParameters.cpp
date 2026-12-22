#include "audio/fx/FxInsertGateParameters.h"

namespace AudioEngine {

bool applyGateParameters(ihub::dsp::Gate& gate, const std::map<std::string, float>& parameters,
                         std::string& error) {
    auto settings = gate.getSettings();

    for (const auto& [key, value] : parameters) {
        if (key == "thresholdDb" || key == "threshold") {
            settings.thresholdDb = juce::jlimit(ihub::dsp::Gate::minThresholdDb,
                                                ihub::dsp::Gate::maxThresholdDb, value);
        } else if (key == "rangeDb" || key == "range" || key == "attenuationDb") {
            settings.rangeDb = juce::jlimit(ihub::dsp::Gate::minRangeDb,
                                            ihub::dsp::Gate::maxRangeDb, value);
        } else if (key == "attackMs" || key == "attack") {
            settings.attackMs = juce::jlimit(ihub::dsp::Gate::minAttackMs,
                                             ihub::dsp::Gate::maxAttackMs, value);
        } else if (key == "holdMs" || key == "hold") {
            settings.holdMs = juce::jlimit(ihub::dsp::Gate::minHoldMs,
                                           ihub::dsp::Gate::maxHoldMs, value);
        } else if (key == "releaseMs" || key == "release") {
            settings.releaseMs = juce::jlimit(ihub::dsp::Gate::minReleaseMs,
                                              ihub::dsp::Gate::maxReleaseMs, value);
        } else {
            error = "unknown gate parameter \"" + key + "\"";
            return false;
        }
    }

    gate.setSettings(settings);
    return true;
}

std::map<std::string, float> readGateParameters(const ihub::dsp::Gate& gate) {
    const auto settings = gate.getSettings();

    return {{"thresholdDb", settings.thresholdDb},
            {"rangeDb", settings.rangeDb},
            {"attackMs", settings.attackMs},
            {"holdMs", settings.holdMs},
            {"releaseMs", settings.releaseMs}};
}

}  // namespace AudioEngine
