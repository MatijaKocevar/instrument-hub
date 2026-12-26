#pragma once

#include <functional>
#include <map>
#include <optional>
#include <string>
#include <vector>

namespace Api {

struct FxInsertState {
    int index = 0;

    std::string type;

    std::string kind;

    std::string id;
    std::string name;

    bool bypassed = false;

    double wet = 1.0;

    int latencySamples = 0;

    std::map<std::string, double> parameters;
};

struct FxChainState {
    int slot = -1;
    int instrumentLatencySamples = 0;
    int fxLatencySamples = 0;
    int latencySamples = 0;
    double latencyMs = 0.0;
    std::vector<FxInsertState> inserts;
};

struct FxTunerState {
    int slot = -1;
    int index = -1;
    bool valid = false;
    double frequencyHz = 0.0;
    int midiNote = -1;
    double cents = 0.0;
    double confidence = 0.0;
    double levelDb = -120.0;
};

struct FxSpectrumState {
    int slot = -1;
    int index = -1;
    double minFrequencyHz = 20.0;
    double maxFrequencyHz = 20000.0;
    std::vector<double> bins;
};

struct FxMeterState {
    int slot = -1;
    int index = -1;
    double gainReductionDb = 0.0;
    bool open = true;
};

struct FxInsertRequest {
    std::string type;
    std::string path;
    std::string id;
    std::string name;
    bool bypassed = false;
    double wet = 1.0;

    int position = -1;

    std::map<std::string, double> parameters;
};

struct FxUpdateRequest {
    std::optional<std::string> name;
    std::optional<bool> bypassed;
    std::optional<double> wet;
    std::optional<int> position;

    std::optional<std::map<std::string, double>> parameters;
};

enum class FxCommandKind { add, replace, update, remove, reorder, clear };

struct FxCommand {
    FxCommandKind kind = FxCommandKind::add;

    int index = -1;

    std::vector<FxInsertRequest> inserts;

    std::vector<int> order;

    FxUpdateRequest update;
};

using FxChainProvider = std::function<bool(int slot, FxChainState&, std::string&)>;
using FxTunerProvider = std::function<bool(int slot, int index, FxTunerState&, std::string&)>;
using FxSpectrumProvider = std::function<bool(int slot, int index, FxSpectrumState&, std::string&)>;
using FxMeterProvider = std::function<bool(int slot, int index, FxMeterState&, std::string&)>;
using FxCommandHandler =
    std::function<bool(int slot, const FxCommand&, FxChainState&, std::string&)>;

using MasterFxChainProvider = std::function<bool(FxChainState&, std::string&)>;
using MasterFxCommandHandler = std::function<bool(const FxCommand&, FxChainState&, std::string&)>;
using MasterGainHandler = std::function<void(double gain)>;
using MasterBalanceHandler = std::function<void(double balance)>;

}  // namespace Api
