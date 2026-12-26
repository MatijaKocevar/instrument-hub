#pragma once

#include <map>
#include <optional>
#include <string>
#include <string_view>
#include <vector>

namespace AudioEngine {

enum class FxInsertType {
    equalizer = 0,
    compressor,
    delay,
    reverb,
    drive,
    limiter,
    gate,
    deesser,
    chorus,
    tuner,
    vst3
};

const char* toString(FxInsertType type) noexcept;

bool fxInsertTypeFromString(std::string_view text, FxInsertType& type) noexcept;

struct FxInsertConfig {
    FxInsertType type = FxInsertType::equalizer;

    std::string path;

    std::string id;

    std::string name;

    bool bypassed = false;

    float wet = 1.0f;

    std::map<std::string, float> parameters;
};

struct FxInsertPatch {
    std::optional<std::string> name;
    std::optional<bool> bypassed;
    std::optional<float> wet;

    std::optional<int> position;

    std::optional<std::map<std::string, float>> parameters;
};

struct FxInsertSnapshot {
    int index = 0;
    FxInsertType type = FxInsertType::equalizer;

    std::string kind;

    std::string id;
    std::string name;

    bool bypassed = false;
    float wet = 1.0f;

    int latencySamples = 0;

    std::map<std::string, float> parameters;
};

struct FxChainSnapshot {
    int slot = -1;

    int instrumentLatencySamples = 0;

    int fxLatencySamples = 0;

    int latencySamples = 0;

    double latencyMs = 0.0;

    std::vector<FxInsertSnapshot> inserts;
};

struct FxTunerReading {
    bool valid = false;
    float frequencyHz = 0.0f;
    int midiNote = -1;
    float cents = 0.0f;
    float confidence = 0.0f;
    float levelDb = -120.0f;
};

struct FxSpectrumReading {
    float minFrequencyHz = 20.0f;
    float maxFrequencyHz = 20000.0f;
    std::vector<float> bins;
};

struct FxMeterReading {
    float gainReductionDb = 0.0f;
    bool open = true;
};

struct FxTransport {
    bool playing = false;
    double bpm = 120.0;
    double ppq = 0.0;
};

}  // namespace AudioEngine
