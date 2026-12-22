#include "audio/fx/FxInsertDeEsserParameters.h"

namespace AudioEngine {

bool applyDeEsserParameters(ihub::dsp::DeEsser& deEsser,
                            const std::map<std::string, float>& parameters, std::string& error) {
    auto settings = deEsser.getSettings();

    for (const auto& [key, value] : parameters) {
        if (key == "frequencyHz" || key == "frequency" || key == "band") {
            settings.frequencyHz = juce::jlimit(ihub::dsp::DeEsser::minFrequencyHz,
                                                ihub::dsp::DeEsser::maxFrequencyHz, value);
        } else if (key == "bandwidth" || key == "bandWidth") {
            settings.bandwidth = juce::jlimit(ihub::dsp::DeEsser::minBandwidth,
                                              ihub::dsp::DeEsser::maxBandwidth, value);
        } else if (key == "thresholdDb" || key == "threshold") {
            settings.thresholdDb = juce::jlimit(ihub::dsp::DeEsser::minThresholdDb,
                                                ihub::dsp::DeEsser::maxThresholdDb, value);
        } else if (key == "reductionDb" || key == "reduction" || key == "amount" ||
                   key == "rangeDb") {
            settings.reductionDb = juce::jlimit(ihub::dsp::DeEsser::minReductionDb,
                                                ihub::dsp::DeEsser::maxReductionDb, value);
        } else if (key == "attackMs" || key == "attack") {
            settings.attackMs = juce::jlimit(ihub::dsp::DeEsser::minAttackMs,
                                             ihub::dsp::DeEsser::maxAttackMs, value);
        } else if (key == "releaseMs" || key == "release") {
            settings.releaseMs = juce::jlimit(ihub::dsp::DeEsser::minReleaseMs,
                                              ihub::dsp::DeEsser::maxReleaseMs, value);
        } else {
            error = "unknown de-esser parameter \"" + key + "\"";
            return false;
        }
    }

    deEsser.setSettings(settings);
    return true;
}

std::map<std::string, float> readDeEsserParameters(const ihub::dsp::DeEsser& deEsser) {
    const auto settings = deEsser.getSettings();

    return {{"frequencyHz", settings.frequencyHz}, {"bandwidth", settings.bandwidth},
            {"thresholdDb", settings.thresholdDb}, {"reductionDb", settings.reductionDb},
            {"attackMs", settings.attackMs},       {"releaseMs", settings.releaseMs}};
}

}  // namespace AudioEngine
