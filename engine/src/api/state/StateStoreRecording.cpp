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
