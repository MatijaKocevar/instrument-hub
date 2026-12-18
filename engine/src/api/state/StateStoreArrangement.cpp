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

}  // namespace Api
