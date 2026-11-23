#include "FxChainController.h"

#include "Session.h"

#include <juce_events/juce_events.h>

namespace ihub::session {

bool FxChainController::getMasterSnapshot(AudioEngine::FxChainSnapshot& snapshot,
                                          std::string& error) const {
    const std::lock_guard<std::mutex> lock(mutex);

    if (!makeMasterSnapshot(snapshot)) {
        error = "no audio session is attached";
        return false;
    }

    return true;
}

bool FxChainController::addMaster(const AudioEngine::FxInsertConfig& insert, int position,
                                  AudioEngine::FxChainSnapshot& snapshot, std::string& error,
                                  bool streamActive) {
    const std::lock_guard<std::mutex> lock(mutex);

    if (!beginMasterEdit(streamActive, error)) return false;

    const bool added =
        masterRack->add(insert, position, sampleRate, maximumBlockSize, numChannels, error);

    if (added) rebuildMaster();

    endMasterEdit();

    return added && makeMasterSnapshot(snapshot);
}

bool FxChainController::replaceMaster(const std::vector<AudioEngine::FxInsertConfig>& chain,
                                      AudioEngine::FxChainSnapshot& snapshot, std::string& error,
                                      bool streamActive) {
    const std::lock_guard<std::mutex> lock(mutex);

    if (!beginMasterEdit(streamActive, error)) return false;

    const bool replaced =
        masterRack->replace(chain, sampleRate, maximumBlockSize, numChannels, error);

    if (replaced) rebuildMaster();

    endMasterEdit();

    return replaced && makeMasterSnapshot(snapshot);
}

bool FxChainController::updateMaster(int index, const AudioEngine::FxInsertPatch& patch,
                                     AudioEngine::FxChainSnapshot& snapshot, std::string& error,
                                     bool streamActive) {
    const std::lock_guard<std::mutex> lock(mutex);

    if (masterRack == nullptr) {
        error = "no audio session is attached";
        return false;
    }

    const bool reorders = patch.position.has_value();

    if (reorders && !beginMasterEdit(streamActive, error)) return false;

    const bool updated =
        masterRack->update(index, patch, sampleRate, maximumBlockSize, numChannels, error);

    if (updated && reorders) rebuildMaster();

    if (reorders) endMasterEdit();

    return updated && makeMasterSnapshot(snapshot);
}

bool FxChainController::removeMaster(int index, AudioEngine::FxChainSnapshot& snapshot,
                                     std::string& error, bool streamActive) {
    const std::lock_guard<std::mutex> lock(mutex);

    if (!beginMasterEdit(streamActive, error)) return false;

    const bool removed = masterRack->remove(index, error);

    if (removed) rebuildMaster();

    endMasterEdit();

    return removed && makeMasterSnapshot(snapshot);
}

bool FxChainController::reorderMaster(const std::vector<int>& order,
                                      AudioEngine::FxChainSnapshot& snapshot, std::string& error,
                                      bool streamActive) {
    const std::lock_guard<std::mutex> lock(mutex);

    if (!beginMasterEdit(streamActive, error)) return false;

    const bool reordered = masterRack->reorder(order, error);

    if (reordered) rebuildMaster();

    endMasterEdit();

    return reordered && makeMasterSnapshot(snapshot);
}

bool FxChainController::clearMaster(AudioEngine::FxChainSnapshot& snapshot, std::string& error,
                                    bool streamActive) {
    const std::lock_guard<std::mutex> lock(mutex);

    if (!beginMasterEdit(streamActive, error)) return false;

    masterRack->clear();
    rebuildMaster();
    endMasterEdit();

    return makeMasterSnapshot(snapshot);
}

bool FxChainController::beginMasterEdit(bool streamActive, std::string& error) {
    if (engine == nullptr || !engine->isPrepared() || masterRack == nullptr) {
        error = "no audio session is attached";
        return false;
    }

    auto& bus = engine->getBus();
    bus.setMasterFxEditing(true);

    if (streamActive) {
        const auto before = renderEpoch.load(std::memory_order_acquire);
        const double deadline = juce::Time::getMillisecondCounterHiRes() + 250.0;

        while (renderEpoch.load(std::memory_order_acquire) == before) {
            if (juce::Time::getMillisecondCounterHiRes() >= deadline) {
                bus.setMasterFxEditing(false);
                error = "the audio thread did not reach a block boundary; try again";
                return false;
            }

            juce::Thread::sleep(1);
        }
    }

    return true;
}

void FxChainController::endMasterEdit() noexcept {
    if (engine != nullptr) engine->getBus().setMasterFxEditing(false);
}

void FxChainController::rebuildMaster() {
    if (engine == nullptr || masterRack == nullptr) return;

    auto& chain = engine->getBus().getMasterChain();
    masterRack->rebuild(chain, sampleRate, maximumBlockSize, numChannels);
    chain.refreshLatency();
}

bool FxChainController::makeMasterSnapshot(AudioEngine::FxChainSnapshot& snapshot) const {
    if (engine == nullptr || masterRack == nullptr) return false;

    const int fxLatency = masterRack->latencySamples();

    snapshot = {};
    snapshot.slot = -1;
    snapshot.instrumentLatencySamples = 0;
    snapshot.fxLatencySamples = fxLatency;
    snapshot.latencySamples = fxLatency;
    snapshot.latencyMs =
        sampleRate > 0.0 ? static_cast<double>(fxLatency) * 1000.0 / sampleRate : 0.0;
    snapshot.inserts = masterRack->snapshots();
    return true;
}

}  // namespace ihub::session
