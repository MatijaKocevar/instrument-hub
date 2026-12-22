#include "api/StateStore.h"

#include <utility>

namespace Api {

void StateStore::setRecordingProvider(RecordingProvider provider) {
    const std::lock_guard<std::mutex> lock(mutex);
    recordingProvider = std::move(provider);
}

RecordingState StateStore::getRecording() const {
    RecordingProvider provider;

    {
        const std::lock_guard<std::mutex> lock(mutex);
        provider = recordingProvider;
    }

    if (provider != nullptr) {
        try {
            return provider();
        } catch (...) {
        }
    }

    return {};
}

void StateStore::setRecordingStartHandler(RecordingActionHandler handler) {
    const std::lock_guard<std::mutex> lock(mutex);
    recordingStartHandler = std::move(handler);
}

bool StateStore::startRecording(std::string& error, int& status) {
    RecordingActionHandler handler;

    {
        const std::lock_guard<std::mutex> lock(mutex);
        handler = recordingStartHandler;
    }

    if (handler == nullptr) {
        status = 503;
        error = "no recording session is attached";
        return false;
    }

    bool applied = false;

    try {
        applied = handler(error, status);
    } catch (...) {
        status = 400;
        error = "the recording request failed";
        return false;
    }

    if (applied) {
        notifyChanged("recording", -1);
        notifyChanged("transport", -1);
    }

    return applied;
}

void StateStore::setRecordingAssetSummaryProvider(RecordingAssetSummaryProvider provider) {
    const std::lock_guard<std::mutex> lock(mutex);
    recordingAssetSummaryProvider = std::move(provider);
}

std::vector<ihub::recording::AudioAssetSummary> StateStore::getRecordingAssetSummaries() const {
    RecordingAssetSummaryProvider provider;

    {
        const std::lock_guard<std::mutex> lock(mutex);
        provider = recordingAssetSummaryProvider;
    }

    if (provider != nullptr) {
        try {
            return provider();
        } catch (...) {
        }
    }

    return {};
}

void StateStore::setRecordingAssetProvider(RecordingAssetProvider provider) {
    const std::lock_guard<std::mutex> lock(mutex);
    recordingAssetProvider = std::move(provider);
}

bool StateStore::getRecordingAsset(const std::string& assetId, ihub::recording::AudioAsset& out,
                                   std::string& error) const {
    RecordingAssetProvider provider;

    {
        const std::lock_guard<std::mutex> lock(mutex);
        provider = recordingAssetProvider;
    }

    if (provider == nullptr) {
        error = "no audio session is attached";
        return false;
    }

    try {
        return provider(assetId, out, error);
    } catch (...) {
        error = "the audio asset request failed";
        return false;
    }
}

void StateStore::setRecordingSpoolProvider(RecordingSpoolProvider provider) {
    const std::lock_guard<std::mutex> lock(mutex);
    recordingSpoolProvider = std::move(provider);
}

ihub::recording::SpoolState StateStore::getRecordingSpool() const {
    RecordingSpoolProvider provider;

    {
        const std::lock_guard<std::mutex> lock(mutex);
        provider = recordingSpoolProvider;
    }

    if (provider != nullptr) {
        try {
            return provider();
        } catch (...) {
        }
    }

    return {};
}

void StateStore::setRecordingSpoolReloadHandler(RecordingSpoolReloadHandler handler) {
    const std::lock_guard<std::mutex> lock(mutex);
    recordingSpoolReloadHandler = std::move(handler);
}

bool StateStore::reloadRecordingSpool(ihub::recording::SpoolState& out, std::string& error) {
    RecordingSpoolReloadHandler handler;

    {
        const std::lock_guard<std::mutex> lock(mutex);
        handler = recordingSpoolReloadHandler;
    }

    if (handler == nullptr) {
        error = "no audio session is attached";
        return false;
    }

    try {
        if (!handler(out, error)) return false;
    } catch (...) {
        error = "the spool reload request failed";
        return false;
    }

    notifyChanged("recording", -1);
    notifyChanged("arrangement", -1);
    return true;
}

void StateStore::setRecordingSpoolRecoverHandler(RecordingSpoolTakeHandler handler) {
    const std::lock_guard<std::mutex> lock(mutex);
    recordingSpoolRecoverHandler = std::move(handler);
}

bool StateStore::recoverRecordingSpoolTake(const std::string& takeId, std::string& error,
                                           int& status) {
    RecordingSpoolTakeHandler handler;

    {
        const std::lock_guard<std::mutex> lock(mutex);
        handler = recordingSpoolRecoverHandler;
    }

    if (handler == nullptr) {
        status = 503;
        error = "no audio session is attached";
        return false;
    }

    try {
        return handler(takeId, error, status);
    } catch (...) {
        status = 400;
        error = "the spool recovery request failed";
        return false;
    }
}

void StateStore::setRecordingSpoolDiscardHandler(RecordingSpoolTakeHandler handler) {
    const std::lock_guard<std::mutex> lock(mutex);
    recordingSpoolDiscardHandler = std::move(handler);
}

bool StateStore::discardRecordingSpoolTake(const std::string& takeId, std::string& error,
                                           int& status) {
    RecordingSpoolTakeHandler handler;

    {
        const std::lock_guard<std::mutex> lock(mutex);
        handler = recordingSpoolDiscardHandler;
    }

    if (handler == nullptr) {
        status = 503;
        error = "no audio session is attached";
        return false;
    }

    try {
        return handler(takeId, error, status);
    } catch (...) {
        status = 400;
        error = "the spool discard request failed";
        return false;
    }
}

void StateStore::setRecordingStopHandler(RecordingActionHandler handler) {
    const std::lock_guard<std::mutex> lock(mutex);
    recordingStopHandler = std::move(handler);
}

bool StateStore::stopRecording(std::string& error, int& status) {
    RecordingActionHandler handler;

    {
        const std::lock_guard<std::mutex> lock(mutex);
        handler = recordingStopHandler;
    }

    if (handler == nullptr) {
        status = 503;
        error = "no recording session is attached";
        return false;
    }

    bool applied = false;

    try {
        applied = handler(error, status);
    } catch (...) {
        status = 400;
        error = "the recording request failed";
        return false;
    }

    if (applied) {
        notifyChanged("recording", -1);
        notifyChanged("transport", -1);
    }

    return applied;
}

}  // namespace Api
