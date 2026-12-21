#include "api/StateStore.h"

#include <utility>

namespace Api {

void StateStore::setArrangementProvider(ArrangementStateProvider provider) {
    const std::lock_guard<std::mutex> lock(mutex);
    arrangementProvider = std::move(provider);
}

ArrangementState StateStore::getArrangement() const {
    ArrangementStateProvider provider;

    {
        const std::lock_guard<std::mutex> lock(mutex);
        provider = arrangementProvider;
    }

    if (provider != nullptr) {
        try {
            return provider();
        } catch (...) {
        }
    }

    return {};
}

void StateStore::setArrangementActiveHandler(ArrangementActiveHandler handler) {
    const std::lock_guard<std::mutex> lock(mutex);
    arrangementActiveHandler = std::move(handler);
}

void StateStore::setArrangementSnapshotProvider(ArrangementSnapshotProvider provider) {
    const std::lock_guard<std::mutex> lock(mutex);
    arrangementSnapshotProvider = std::move(provider);
}

ihub::arrangement::ArrangementSnapshot StateStore::getArrangementSnapshot() const {
    ArrangementSnapshotProvider provider;

    {
        const std::lock_guard<std::mutex> lock(mutex);
        provider = arrangementSnapshotProvider;
    }

    if (provider != nullptr) {
        try {
            return provider();
        } catch (...) {
        }
    }

    return {};
}

void StateStore::setArrangementMutationHandler(ArrangementMutationHandler handler) {
    const std::lock_guard<std::mutex> lock(mutex);
    arrangementMutationHandler = std::move(handler);
}

bool StateStore::applyArrangementMutation(const std::string& operation, const std::string& targetId,
                                          const std::string& secondaryId, const juce::var& body,
                                          ihub::arrangement::ArrangementSnapshot& snapshot,
                                          std::string& error, int& status) {
    ArrangementMutationHandler handler;

    {
        const std::lock_guard<std::mutex> lock(mutex);
        handler = arrangementMutationHandler;
    }

    if (handler == nullptr) {
        status = 503;
        error = "no arrangement is attached";
        return false;
    }

    bool applied = false;

    try {
        applied = handler(operation, targetId, secondaryId, body, snapshot, error, status);
    } catch (...) {
        status = 400;
        error = "the arrangement command failed";
        return false;
    }

    return applied;
}

bool StateStore::setArrangementActive(bool active, std::string& error) {
    ArrangementActiveHandler handler;

    {
        const std::lock_guard<std::mutex> lock(mutex);
        handler = arrangementActiveHandler;
    }

    if (handler == nullptr) {
        error = "no audio session is attached";
        return false;
    }

    bool applied = false;

    try {
        applied = handler(active, error);
    } catch (...) {
        error = "the arrangement mode request failed";
        return false;
    }

    if (applied) notifyChanged("arrangement", -1);

    return applied;
}

void StateStore::noteArrangementEdit() { notifyEdited("arrangement", -1); }

}  // namespace Api
