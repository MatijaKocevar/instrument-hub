#include "ArrangementPlayback.h"

#include <algorithm>
#include <utility>

namespace AudioEngine {

void ArrangementPlayback::reset() noexcept {
    const std::lock_guard<std::mutex> lock(mutex);
    published.store(nullptr, std::memory_order_release);
    active.reset();
    activeVersion = 0;
    retired.clear();
    audioObservedVersion.store(0, std::memory_order_release);
}

void ArrangementPlayback::publish(std::unique_ptr<ihub::arrangement::PlaybackSnapshot> next,
                                  bool audioRunning) {
    if (next == nullptr) return;

    const std::lock_guard<std::mutex> lock(mutex);
    next->version = ++nextVersion;

    if (active != nullptr) retired.push_back({activeVersion, std::move(active)});

    active = std::move(next);
    activeVersion = active->version;
    published.store(active.get(), std::memory_order_release);
    reclaimLocked(audioRunning);
}

void ArrangementPlayback::reclaim(bool audioRunning) {
    const std::lock_guard<std::mutex> lock(mutex);
    reclaimLocked(audioRunning);
}

void ArrangementPlayback::reclaimLocked(bool audioRunning) {
    if (!audioRunning) {
        retired.clear();
        return;
    }

    const auto observed = audioObservedVersion.load(std::memory_order_acquire);

    retired.erase(std::remove_if(retired.begin(), retired.end(),
                                 [observed](const RetiredSnapshot& entry) {
                                     return entry.version < observed;
                                 }),
                  retired.end());
}

ihub::arrangement::PlaybackSnapshot* ArrangementPlayback::acquireForAudio() noexcept {
    auto* snapshot = published.load(std::memory_order_acquire);
    const auto version = snapshot != nullptr ? snapshot->version : 0;
    audioObservedVersion.store(version, std::memory_order_release);
    return snapshot;
}

std::uint64_t ArrangementPlayback::getAudioObservedVersion() const noexcept {
    return audioObservedVersion.load(std::memory_order_acquire);
}

}  // namespace AudioEngine
