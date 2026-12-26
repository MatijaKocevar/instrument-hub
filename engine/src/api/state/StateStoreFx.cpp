#include "api/StateStore.h"

#include <algorithm>
#include <utility>

namespace Api {

void StateStore::setFxHandlers(FxChainProvider provider, FxCommandHandler handler) {
    const std::lock_guard<std::mutex> lock(mutex);
    fxProvider = std::move(provider);
    fxHandler = std::move(handler);
}

void StateStore::setFxTunerProvider(FxTunerProvider provider) {
    const std::lock_guard<std::mutex> lock(mutex);
    fxTunerProvider = std::move(provider);
}

void StateStore::setFxSpectrumProvider(FxSpectrumProvider provider) {
    const std::lock_guard<std::mutex> lock(mutex);
    fxSpectrumProvider = std::move(provider);
}

void StateStore::setFxMeterProvider(FxMeterProvider provider) {
    const std::lock_guard<std::mutex> lock(mutex);
    fxMeterProvider = std::move(provider);
}

void StateStore::setMasterFxHandlers(MasterFxChainProvider provider,
                                     MasterFxCommandHandler handler) {
    const std::lock_guard<std::mutex> lock(mutex);
    masterFxProvider = std::move(provider);
    masterFxHandler = std::move(handler);
}

void StateStore::setMasterGainHandler(MasterGainHandler handler) {
    const std::lock_guard<std::mutex> lock(mutex);
    masterGainHandler = std::move(handler);
}

void StateStore::setMasterBalanceHandler(MasterBalanceHandler handler) {
    const std::lock_guard<std::mutex> lock(mutex);
    masterBalanceHandler = std::move(handler);
}

bool StateStore::getFxChain(int slot, FxChainState& chain, std::string& error) const {
    FxChainProvider provider;

    {
        const std::lock_guard<std::mutex> lock(mutex);

        if (slot < 0 || slot >= numSlots) {
            error = "patch slot is out of range";
            return false;
        }

        provider = fxProvider;
    }

    if (provider == nullptr) {
        error = "no audio session is attached";
        return false;
    }

    try {
        return provider(slot, chain, error);
    } catch (...) {
        error = "the FX chain reader failed";
        return false;
    }
}

bool StateStore::getFxTuner(int slot, int index, FxTunerState& tuner, std::string& error) const {
    FxTunerProvider provider;

    {
        const std::lock_guard<std::mutex> lock(mutex);

        if (slot < 0 || slot >= numSlots) {
            error = "patch slot is out of range";
            return false;
        }

        provider = fxTunerProvider;
    }

    if (provider == nullptr) {
        error = "no audio session is attached";
        return false;
    }

    try {
        return provider(slot, index, tuner, error);
    } catch (...) {
        error = "the tuner reader failed";
        return false;
    }
}

bool StateStore::getFxSpectrum(int slot, int index, FxSpectrumState& spectrum,
                               std::string& error) const {
    FxSpectrumProvider provider;

    {
        const std::lock_guard<std::mutex> lock(mutex);

        if (slot < 0 || slot >= numSlots) {
            error = "patch slot is out of range";
            return false;
        }

        provider = fxSpectrumProvider;
    }

    if (provider == nullptr) {
        error = "no audio session is attached";
        return false;
    }

    try {
        return provider(slot, index, spectrum, error);
    } catch (...) {
        error = "the EQ spectrum reader failed";
        return false;
    }
}

bool StateStore::getFxMeter(int slot, int index, FxMeterState& meter, std::string& error) const {
    FxMeterProvider provider;

    {
        const std::lock_guard<std::mutex> lock(mutex);

        if (slot < 0 || slot >= numSlots) {
            error = "patch slot is out of range";
            return false;
        }

        provider = fxMeterProvider;
    }

    if (provider == nullptr) {
        error = "no audio session is attached";
        return false;
    }

    try {
        return provider(slot, index, meter, error);
    } catch (...) {
        error = "the insert meter reader failed";
        return false;
    }
}

bool StateStore::applyFxCommand(int slot, const FxCommand& command, FxChainState& chain,
                                std::string& error) {
    FxCommandHandler handler;

    {
        const std::lock_guard<std::mutex> lock(mutex);

        if (slot < 0 || slot >= numSlots) {
            error = "patch slot is out of range";
            return false;
        }

        handler = fxHandler;
    }

    if (handler == nullptr) {
        error = "no audio session is attached";
        return false;
    }

    bool applied = false;

    try {
        applied = handler(slot, command, chain, error);
    } catch (...) {
        error = "the FX chain edit failed";
        return false;
    }

    if (applied) {
        notifyEdited("patch", slot);
        notifyChanged("patch", slot);
    }

    return applied;
}

bool StateStore::getMasterFxChain(FxChainState& chain, std::string& error) const {
    MasterFxChainProvider provider;

    {
        const std::lock_guard<std::mutex> lock(mutex);
        provider = masterFxProvider;
    }

    if (provider == nullptr) {
        error = "no audio session is attached";
        return false;
    }

    try {
        return provider(chain, error);
    } catch (...) {
        error = "the master FX chain reader failed";
        return false;
    }
}

bool StateStore::applyMasterFxCommand(const FxCommand& command, FxChainState& chain,
                                      std::string& error) {
    MasterFxCommandHandler handler;

    {
        const std::lock_guard<std::mutex> lock(mutex);
        handler = masterFxHandler;
    }

    if (handler == nullptr) {
        error = "no audio session is attached";
        return false;
    }

    bool applied = false;

    try {
        applied = handler(command, chain, error);
    } catch (...) {
        error = "the master FX chain edit failed";
        return false;
    }

    if (applied) {
        notifyEdited("master", -1);
        notifyChanged("master", -1);
    }

    return applied;
}

}  // namespace Api
