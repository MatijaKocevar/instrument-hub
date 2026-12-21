#pragma once

#include "arrangement/PlaybackTypes.h"

#include <juce_core/juce_core.h>

#include <atomic>
#include <cstdint>
#include <memory>
#include <mutex>
#include <vector>

namespace AudioEngine {

class ArrangementPlayback final {
public:
    ArrangementPlayback() = default;

    void reset() noexcept;

    void publish(std::unique_ptr<ihub::arrangement::PlaybackSnapshot> next, bool audioRunning);

    void reclaim(bool audioRunning);

    ihub::arrangement::PlaybackSnapshot* acquireForAudio() noexcept;

    std::uint64_t getAudioObservedVersion() const noexcept;

private:
    struct RetiredSnapshot {
        std::uint64_t version = 0;
        std::unique_ptr<ihub::arrangement::PlaybackSnapshot> snapshot;
    };

    void reclaimLocked(bool audioRunning);

    mutable std::mutex mutex;
    std::unique_ptr<ihub::arrangement::PlaybackSnapshot> active;
    std::uint64_t activeVersion = 0;
    std::uint64_t nextVersion = 0;
    std::vector<RetiredSnapshot> retired;
    std::atomic<ihub::arrangement::PlaybackSnapshot*> published{nullptr};
    std::atomic<std::uint64_t> audioObservedVersion{0};

    JUCE_DECLARE_NON_COPYABLE_WITH_LEAK_DETECTOR(ArrangementPlayback)
};

}  // namespace AudioEngine
