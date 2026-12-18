#include "session/WarmPoolController.h"

#include <algorithm>

namespace ihub::session {

void WarmPoolController::activateArrangement(const std::vector<int>& slots) {
    {
        const std::lock_guard<std::mutex> lock(armMutex);

        if (warmPool == nullptr) return;

        for (const int pinned : arrangementPinnedSlots) {
            if (arrangementReady != nullptr && pinned >= 0 && pinned < arrangementReadySlots)
                arrangementReady[static_cast<std::size_t>(pinned)].store(false,
                                                                         std::memory_order_release);

            warmPool->release(pinned);
        }

        arrangementPinnedSlots.clear();
        arrangementSlots.clear();

        if (arrangementReady != nullptr)
            for (int slot = 0; slot < arrangementReadySlots; ++slot)
                arrangementReady[static_cast<std::size_t>(slot)].store(false,
                                                                       std::memory_order_release);

        const int slotCount = warmPool->getNumSlots();

        for (const int slot : slots) {
            if (slot < 0 || slot >= slotCount) continue;

            if (std::find(arrangementSlots.begin(), arrangementSlots.end(), slot) !=
                arrangementSlots.end())
                continue;

            arrangementSlots.push_back(slot);
        }

        warmPool->setArrangementSlots(arrangementSlots);
        (void)warmPool->preloadAll();

        for (const int slot : arrangementSlots) {
            if (!warmPool->isWarm(slot)) continue;

            if (auto* instance = warmPool->acquire(slot); instance != nullptr) {
                bindVoice(slot, instance);
                arrangementPinnedSlots.push_back(slot);

                if (arrangementReady != nullptr && slot >= 0 && slot < arrangementReadySlots) {
                    arrangementReady[static_cast<std::size_t>(slot)].store(
                        true, std::memory_order_release);
                }
            }
        }
    }

    notifyArrangementObserver(-1);
}

void WarmPoolController::deactivateArrangement() noexcept {
    {
        const std::lock_guard<std::mutex> lock(armMutex);

        arrangementSlots.clear();

        if (warmPool != nullptr) {
            warmPool->setArrangementSlots({});

            for (const int pinned : arrangementPinnedSlots) {
                if (arrangementReady != nullptr && pinned >= 0 && pinned < arrangementReadySlots)
                    arrangementReady[static_cast<std::size_t>(pinned)].store(
                        false, std::memory_order_release);

                warmPool->release(pinned);
            }
        }

        arrangementPinnedSlots.clear();

        if (arrangementReady != nullptr)
            for (int slot = 0; slot < arrangementReadySlots; ++slot)
                arrangementReady[static_cast<std::size_t>(slot)].store(false,
                                                                       std::memory_order_release);
    }

    try {
        notifyArrangementObserver(-1);
    } catch (...) {
    }
}

void WarmPoolController::failureCallback(int slot) {
    SlotStateObserver slotObserver;
    ArrangementObserver arrObserver;

    {
        const std::lock_guard<std::mutex> lock(armMutex);
        slotObserver = slotStateObserver;
        arrObserver = arrangementObserver;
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

void WarmPoolController::notifyArrangementObserver(int slot) const {
    ArrangementObserver observer;

    {
        const std::lock_guard<std::mutex> lock(armMutex);
        observer = arrangementObserver;
    }

    if (observer != nullptr) {
        try {
            observer(slot);
        } catch (...) {
        }
    }
}

bool WarmPoolController::isArrangementRequestedLocked(int slot) const noexcept {
    return std::find(arrangementSlots.begin(), arrangementSlots.end(), slot) !=
           arrangementSlots.end();
}

bool WarmPoolController::removeArrangementPinLocked(int slot) noexcept {
    const auto found =
        std::find(arrangementPinnedSlots.begin(), arrangementPinnedSlots.end(), slot);

    if (found == arrangementPinnedSlots.end()) return false;

    arrangementPinnedSlots.erase(found);

    if (arrangementReady != nullptr && slot >= 0 && slot < arrangementReadySlots) {
        arrangementReady[static_cast<std::size_t>(slot)].store(false, std::memory_order_release);
    }

    return true;
}

}  // namespace ihub::session
