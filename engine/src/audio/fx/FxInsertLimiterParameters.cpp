#include "audio/fx/FxInsertLimiterParameters.h"

namespace AudioEngine {

bool applyLimiterParameters(ihub::dsp::Limiter& limiter,
                            const std::map<std::string, float>& parameters, std::string& error) {
    auto settings = limiter.getSettings();

    for (const auto& [key, value] : parameters) {
        if (key == "thresholdDb" || key == "threshold" || key == "ceilingDb" || key == "ceiling") {
            settings.thresholdDb = juce::jlimit(ihub::dsp::Limiter::minThresholdDb,
                                                ihub::dsp::Limiter::maxThresholdDb, value);
        } else if (key == "releaseMs" || key == "release") {
            settings.releaseMs = juce::jlimit(ihub::dsp::Limiter::minReleaseMs,
                                              ihub::dsp::Limiter::maxReleaseMs, value);
        } else if (key == "makeupDb" || key == "makeup") {
            settings.makeupDb = juce::jlimit(ihub::dsp::Limiter::minMakeupDb,
                                             ihub::dsp::Limiter::maxMakeupDb, value);
        } else {
            error = "unknown limiter parameter \"" + key + "\"";
            return false;
        }
    }

    limiter.setSettings(settings);
    return true;
}

std::map<std::string, float> readLimiterParameters(const ihub::dsp::Limiter& limiter) {
    const auto settings = limiter.getSettings();

    return {{"thresholdDb", settings.thresholdDb},
            {"releaseMs", settings.releaseMs},
            {"makeupDb", settings.makeupDb}};
}

}  // namespace AudioEngine
