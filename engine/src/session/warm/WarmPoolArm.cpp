#include "session/WarmPoolController.h"

#include "audio/SlotSwitcher.h"

#include <algorithm>

namespace ihub::session {

void WarmPoolController::arm(int slot) {
    if (switcher == nullptr) return;

    if (slot < 0) {
        disarm();
        return;
    }

    const std::lock_guard<std::mutex> lock(armMutex);

    pendingArmSlot.store(slot, std::memory_order_relaxed);
    requestedSlot.store(slot, std::memory_order_relaxed);

    if (warmPool == nullptr) return;

    if (warmPool->isWarm(slot)) {
        if (auto* instance = warmPool->acquire(slot); instance != nullptr) {
            (void)finishArmLocked(slot, instance);
            return;
        }
    }

    if (!warmPool->hasRequest(slot)) {
        (void)finishArmLocked(slot, nullptr);
        return;
    }

    if (pinnedPreviousSlot >= 0 && pinnedPreviousSlot != slot) {
        warmPool->release(pinnedPreviousSlot);
        pinnedPreviousSlot = -1;
    }

    warmPool->setActiveSlot(slot);
    (void)warmPool->preloadAll();
}

void WarmPoolController::disarm() {
    const std::lock_guard<std::mutex> lock(armMutex);

    if (switcher != nullptr) switcher->disarm();

    requestedSlot.store(-1, std::memory_order_relaxed);
    pendingArmSlot.store(-1, std::memory_order_relaxed);
    activeSlot.store(-1, std::memory_order_relaxed);
}

void WarmPoolController::resetArmState() noexcept {
    requestedSlot.store(-1, std::memory_order_relaxed);
    activeSlot.store(-1, std::memory_order_relaxed);
    pendingArmSlot.store(-1, std::memory_order_relaxed);
    pinnedActiveSlot = -1;
    pinnedPreviousSlot = -1;
    arrangementSlots.clear();
    arrangementPinnedSlots.clear();

    if (arrangementReady != nullptr)
        for (int slot = 0; slot < arrangementReadySlots; ++slot)
            arrangementReady[static_cast<std::size_t>(slot)].store(false,
                                                                   std::memory_order_relaxed);
}

void WarmPoolController::replaceRequest(int slot, const juce::String& requestId, bool wasActive,
                                        bool wasRequested) {
    bool hadArrangementPin = false;

    {
        const std::lock_guard<std::mutex> lock(armMutex);

        if (warmPool == nullptr) return;

        int pinsToRelease = 0;

        if (pinnedActiveSlot == slot) {
            pinnedActiveSlot = -1;
            ++pinsToRelease;
        }

        if (pinnedPreviousSlot == slot) {
            pinnedPreviousSlot = -1;
            ++pinsToRelease;
        }

        if (removeArrangementPinLocked(slot)) {
            hadArrangementPin = true;
            ++pinsToRelease;
        }

        if (pinsToRelease <= 0) pinsToRelease = 1;

        for (int pin = 0; pin < pinsToRelease; ++pin) warmPool->release(slot);

        setRequest(slot, requestId);

        if (wasActive) {
            pendingArmSlot.store(slot, std::memory_order_relaxed);
            requestedSlot.store(slot, std::memory_order_relaxed);
        } else if (wasRequested) {
            pendingArmSlot.store(slot, std::memory_order_relaxed);
        }

        if (hadArrangementPin) (void)warmPool->preloadAll();
    }

    if (hadArrangementPin) notifyArrangementObserver(slot);
}

void WarmPoolController::warmCallback(int slot) {
    SlotStateObserver slotObserver;
    ArrangementObserver arrObserver;

    {
        const std::lock_guard<std::mutex> lock(armMutex);
        slotObserver = slotStateObserver;
        arrObserver = arrangementObserver;

        if (warmPool != nullptr) {
            if (auto* instance = warmPool->acquire(slot); instance != nullptr) {
                bindVoice(slot, instance);

                const bool consumedByStage = pendingArmSlot.load(std::memory_order_relaxed) == slot;
                if (consumedByStage) (void)finishArmLocked(slot, instance);

                if (isArrangementRequestedLocked(slot) &&
                    std::find(arrangementPinnedSlots.begin(), arrangementPinnedSlots.end(), slot) ==
                        arrangementPinnedSlots.end()) {
                    if (auto* arrangementInstance = warmPool->acquire(slot);
                        arrangementInstance != nullptr) {
                        bindVoice(slot, arrangementInstance);
                        arrangementPinnedSlots.push_back(slot);

                        if (arrangementReady != nullptr && slot >= 0 &&
                            slot < arrangementReadySlots) {
                            arrangementReady[static_cast<std::size_t>(slot)].store(
                                true, std::memory_order_release);
                        }
                    }
                }

                if (!consumedByStage) warmPool->release(slot);
            }
        }
    }

    if (arrObserver != nullptr) {
        try {
            arrObserver(slot);
        } catch (...) {
        }
    }

    if (slotObserver != nullptr) {
        try {
            slotObserver(slot);
        } catch (...) {
        }
    }
}

bool WarmPoolController::finishArmLocked(int slot, AudioEngine::SlotSource* pinnedInstance) {
    if (warmPool == nullptr || switcher == nullptr) return false;

    if (beforeArmHook) beforeArmHook(slot);

    bindVoice(slot, pinnedInstance);

    switcher->armSlot(slot);

    const int oldActive = pinnedActiveSlot;
    const int oldPrevious = pinnedPreviousSlot;

    activeSlot.store(slot, std::memory_order_relaxed);
    pendingArmSlot.store(-1, std::memory_order_relaxed);

    if (oldActive == slot) {
        warmPool->release(slot);
        return true;
    }

    if (oldPrevious >= 0 && oldPrevious != slot) warmPool->release(oldPrevious);

    pinnedPreviousSlot = oldActive;
    pinnedActiveSlot = slot;

    if (slot == oldPrevious) warmPool->release(slot);

    return true;
}

}  // namespace ihub::session
