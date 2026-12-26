#include "Session.h"

namespace ihub {

bool Session::getSlotFxChain(int slot, AudioEngine::FxChainSnapshot& snapshot,
                             std::string& error) const {
    return fxChain.getSnapshot(slot, snapshot, error);
}

bool Session::getMasterFxChain(AudioEngine::FxChainSnapshot& snapshot, std::string& error) const {
    return fxChain.getMasterSnapshot(snapshot, error);
}

bool Session::getSlotTunerReading(int slot, int index, AudioEngine::FxTunerReading& reading,
                                  std::string& error) const {
    return fxChain.getTunerReading(slot, index, reading, error);
}

bool Session::getSlotEqSpectrum(int slot, int index, AudioEngine::FxSpectrumReading& reading,
                                std::string& error) const {
    return fxChain.getEqSpectrum(slot, index, reading, error);
}

bool Session::getSlotFxMeter(int slot, int index, AudioEngine::FxMeterReading& reading,
                             std::string& error) const {
    return fxChain.getMeterReading(slot, index, reading, error);
}

bool Session::addSlotFx(int slot, const AudioEngine::FxInsertConfig& insert, int position,
                        AudioEngine::FxChainSnapshot& snapshot, std::string& error) {
    return fxChain.add(slot, insert, position, snapshot, error, isStreamActive());
}

bool Session::replaceSlotFx(int slot, const std::vector<AudioEngine::FxInsertConfig>& chain,
                            AudioEngine::FxChainSnapshot& snapshot, std::string& error) {
    return fxChain.replace(slot, chain, snapshot, error, isStreamActive());
}

bool Session::updateSlotFx(int slot, int index, const AudioEngine::FxInsertPatch& patch,
                           AudioEngine::FxChainSnapshot& snapshot, std::string& error) {
    return fxChain.update(slot, index, patch, snapshot, error, isStreamActive());
}

bool Session::removeSlotFx(int slot, int index, AudioEngine::FxChainSnapshot& snapshot,
                           std::string& error) {
    return fxChain.remove(slot, index, snapshot, error, isStreamActive());
}

bool Session::reorderSlotFx(int slot, const std::vector<int>& order,
                            AudioEngine::FxChainSnapshot& snapshot, std::string& error) {
    return fxChain.reorder(slot, order, snapshot, error, isStreamActive());
}

bool Session::clearSlotFx(int slot, AudioEngine::FxChainSnapshot& snapshot, std::string& error) {
    return fxChain.clear(slot, snapshot, error, isStreamActive());
}

bool Session::addMasterFx(const AudioEngine::FxInsertConfig& insert, int position,
                          AudioEngine::FxChainSnapshot& snapshot, std::string& error) {
    return fxChain.addMaster(insert, position, snapshot, error, isStreamActive());
}

bool Session::replaceMasterFx(const std::vector<AudioEngine::FxInsertConfig>& chain,
                              AudioEngine::FxChainSnapshot& snapshot, std::string& error) {
    return fxChain.replaceMaster(chain, snapshot, error, isStreamActive());
}

bool Session::updateMasterFx(int index, const AudioEngine::FxInsertPatch& patch,
                             AudioEngine::FxChainSnapshot& snapshot, std::string& error) {
    return fxChain.updateMaster(index, patch, snapshot, error, isStreamActive());
}

bool Session::removeMasterFx(int index, AudioEngine::FxChainSnapshot& snapshot,
                             std::string& error) {
    return fxChain.removeMaster(index, snapshot, error, isStreamActive());
}

bool Session::reorderMasterFx(const std::vector<int>& order, AudioEngine::FxChainSnapshot& snapshot,
                              std::string& error) {
    return fxChain.reorderMaster(order, snapshot, error, isStreamActive());
}

bool Session::clearMasterFx(AudioEngine::FxChainSnapshot& snapshot, std::string& error) {
    return fxChain.clearMaster(snapshot, error, isStreamActive());
}

void Session::setMasterGain(float linearGain) noexcept {
    if (engine != nullptr) engine->getBus().setMasterGain(linearGain);
}

void Session::setMasterBalance(float balance) noexcept {
    if (engine != nullptr) engine->getBus().setMasterBalance(balance);
}

void Session::updateFxTransport() noexcept {
    fxChain.updateTransport(transportControl.getFxTransport());
}

}  // namespace ihub
