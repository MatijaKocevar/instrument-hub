#include "audio/fx/FxInsertChorusParameters.h"

namespace AudioEngine {

bool applyChorusParameters(ihub::dsp::Chorus& chorus,
                           const std::map<std::string, float>& parameters, std::string& error) {
    auto settings = chorus.getSettings();

    for (const auto& [key, value] : parameters) {
        if (key == "rateHz" || key == "rate") {
            settings.rateHz =
                juce::jlimit(ihub::dsp::Chorus::minRateHz, ihub::dsp::Chorus::maxRateHz, value);
        } else if (key == "depth") {
            settings.depth =
                juce::jlimit(ihub::dsp::Chorus::minDepth, ihub::dsp::Chorus::maxDepth, value);
        } else if (key == "delayMs" || key == "centreDelayMs" || key == "centerDelayMs" ||
                   key == "delay") {
            settings.delayMs =
                juce::jlimit(ihub::dsp::Chorus::minDelayMs, ihub::dsp::Chorus::maxDelayMs, value);
        } else if (key == "feedback") {
            settings.feedback =
                juce::jlimit(ihub::dsp::Chorus::minFeedback, ihub::dsp::Chorus::maxFeedback, value);
        } else if (key == "stereoWidth" || key == "width" || key == "stereo") {
            settings.stereoWidth = juce::jlimit(ihub::dsp::Chorus::minStereoWidth,
                                                ihub::dsp::Chorus::maxStereoWidth, value);
        } else {
            error = "unknown chorus parameter \"" + key + "\"";
            return false;
        }
    }

    chorus.setSettings(settings);
    return true;
}

std::map<std::string, float> readChorusParameters(const ihub::dsp::Chorus& chorus) {
    const auto settings = chorus.getSettings();

    return {{"rateHz", settings.rateHz},
            {"depth", settings.depth},
            {"delayMs", settings.delayMs},
            {"feedback", settings.feedback},
            {"stereoWidth", settings.stereoWidth}};
}

}  // namespace AudioEngine
