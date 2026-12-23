#include "Session.h"

#include "arrangement/PlaybackBuilder.h"

#include <algorithm>
#include <cmath>
#include <utility>

namespace ihub {

namespace {
bool containsSlot(const std::vector<int>& slots, int slot) {
    return std::find(slots.begin(), slots.end(), slot) != slots.end();
}

std::uint64_t slotBit(int slot) noexcept {
    if (slot < 0 || slot >= AudioEngine::ArrangementMix::maximumTrackSlots) return 0;

    return std::uint64_t{1} << static_cast<unsigned>(slot);
}
}  // namespace

std::vector<Session::ArrangementTrackEntry> Session::arrangementTrackEntries() const {
    std::vector<ArrangementTrackEntry> entries;

    if (!config.tracks.empty()) {
        entries.reserve(config.tracks.size());

        for (const auto& track : config.tracks) {
            if (track.slot < 0 || track.slot >= static_cast<int>(config.slots.size())) continue;

            ArrangementTrackEntry entry;
            entry.id = track.id;
            entry.name = track.name.empty()
                             ? config.slots[static_cast<std::size_t>(track.slot)].name
                             : track.name;
            entry.slot = track.slot;
            entries.push_back(std::move(entry));
        }
    } else {
        const int count = juce::jmin(defaultTrackSlots, static_cast<int>(config.slots.size()));
        entries.reserve(static_cast<std::size_t>(juce::jmax(0, count)));

        for (int slot = 0; slot < count; ++slot) {
            ArrangementTrackEntry entry;
            entry.id = "track-" + std::to_string(slot + 1);
            entry.name = config.slots[static_cast<std::size_t>(slot)].name;
            entry.slot = slot;
            entries.push_back(std::move(entry));
        }
    }

    std::sort(entries.begin(), entries.end(),
              [](const ArrangementTrackEntry& left, const ArrangementTrackEntry& right) {
                  return left.slot < right.slot;
              });

    for (int index = 0; index < static_cast<int>(entries.size()); ++index)
        entries[static_cast<std::size_t>(index)].index = index;

    return entries;
}

std::vector<std::string> Session::arrangementTrackIds() const {
    std::vector<std::string> ids;
    const auto entries = arrangementTrackEntries();
    ids.reserve(entries.size());

    for (const auto& entry : entries) ids.push_back(entry.id);

    return ids;
}

bool Session::loadArrangementData(const arrangement::ArrangementData& data, std::string& error) {
    resetRecordingState();

    if (!arrangementModel.replaceData(data, arrangementTrackIds(), error)) return false;

    refreshArrangementPlayback();
    return true;
}

bool Session::arrangementSlotHasSource(int slot) const noexcept {
    if (slot < 0 || slot >= static_cast<int>(config.slots.size())) return false;

    return config.slots[static_cast<std::size_t>(slot)].kind != SessionSlotKind::empty;
}

void Session::resetArrangementState() noexcept {
    arrangementActiveFlag.store(false, std::memory_order_release);

    {
        const std::lock_guard<std::mutex> lock(arrangementMutex);
        arrangementRequestedSlots.clear();
        arrangementWarmSlots.clear();
        arrangementLimitErrors.clear();
    }

    arrangementPlayback.reset();
    arrangementScheduler.reset();

    for (auto& reader : audioClipReaders)
        if (reader != nullptr) reader->reset();

    resetRecordingState();
    renderBlockCounter = 0;
}

bool Session::setArrangementActive(bool active, std::string& error) {
    error.clear();

    const std::lock_guard<std::mutex> controlLock(arrangementControlMutex);

    if (engine == nullptr || switcher == nullptr || arrangementMix == nullptr ||
        warmPool.getPool() == nullptr) {
        error = "no audio session is attached";
        return false;
    }

    if (!active) {
        if (!arrangementActiveFlag.load(std::memory_order_acquire)) return true;

        arrangementActiveFlag.store(false, std::memory_order_release);
        arrangementMix->setActive(false);

        if (isStreamActive()) {
            const double deadline = juce::Time::getMillisecondCounterHiRes() + 50.0;

            while (arrangementMix->getPhase() > 0.0f &&
                   juce::Time::getMillisecondCounterHiRes() < deadline) {
                juce::Thread::sleep(1);
            }
        }

        {
            const std::lock_guard<std::mutex> lock(arrangementMutex);
            arrangementRequestedSlots.clear();
            arrangementWarmSlots.clear();
            arrangementLimitErrors.clear();
        }

        arrangementArmedMask.store(0, std::memory_order_release);
        arrangementMonitorMask.store(0, std::memory_order_release);
        arrangementMix->setTrackMask(0);
        arrangementMix->setReadyMask(0);
        warmPool.deactivateArrangement();
        return true;
    }

    if (arrangementActiveFlag.load(std::memory_order_acquire)) {
        refreshArrangementRenderState();
        return true;
    }

    const auto entries = arrangementTrackEntries();
    std::vector<int> requestedSlots;
    std::vector<int> warmSlots;
    std::vector<std::string> limitErrors(static_cast<std::size_t>(engine->getNumSlots()));
    const int instanceLimit = AudioEngine::WarmPool::maximumWarmInstances;

    for (const auto& entry : entries) {
        if (!arrangementSlotHasSource(entry.slot)) continue;

        if (entry.slot < 0 || entry.slot >= engine->getNumSlots()) continue;

        if (containsSlot(requestedSlots, entry.slot)) continue;

        requestedSlots.push_back(entry.slot);

        if (static_cast<int>(warmSlots.size()) < instanceLimit) {
            warmSlots.push_back(entry.slot);
        } else if (entry.slot < static_cast<int>(limitErrors.size())) {
            limitErrors[static_cast<std::size_t>(entry.slot)] = "warm pool instance limit reached";
        }
    }

    std::uint64_t trackMask = 0;

    for (const int slot : requestedSlots) trackMask |= slotBit(slot);

    {
        const std::lock_guard<std::mutex> lock(arrangementMutex);
        arrangementRequestedSlots = requestedSlots;
        arrangementWarmSlots = warmSlots;
        arrangementLimitErrors = std::move(limitErrors);
    }

    arrangementMix->setTrackMask(trackMask);
    arrangementMix->setActive(true);
    arrangementActiveFlag.store(true, std::memory_order_release);
    warmPool.activateArrangement(warmSlots);
    refreshArrangementRenderState();
    return true;
}

bool Session::isArrangementActive() const noexcept {
    return arrangementActiveFlag.load(std::memory_order_acquire);
}

void Session::refreshArrangementInputMasks() {
    const auto snapshot = arrangementModel.snapshot();
    const auto entries = arrangementTrackEntries();
    const int selectedSlot = arrangementSelectedSlot.load(std::memory_order_relaxed);
    std::uint64_t armedMask = 0;
    std::uint64_t monitorMask = 0;

    for (const auto& entry : entries) {
        if (entry.slot < 0 || entry.slot >= AudioEngine::ArrangementMix::maximumTrackSlots)
            continue;

        const auto track = std::find_if(
            snapshot.data.tracks.begin(), snapshot.data.tracks.end(),
            [&entry](const arrangement::TrackArrangement& candidate) {
                return candidate.id == entry.id;
            });

        if (track == snapshot.data.tracks.end()) continue;

        if (track->armed) armedMask |= slotBit(entry.slot);

        if (track->armed && track->monitored) monitorMask |= slotBit(entry.slot);
    }

    if (armedMask == 0 && selectedSlot >= 0) {
        const auto selected = std::find_if(
            snapshot.data.tracks.begin(), snapshot.data.tracks.end(),
            [selectedSlot, &entries](const arrangement::TrackArrangement& candidate) {
                const auto entry = std::find_if(
                    entries.begin(), entries.end(),
                    [&candidate](const ArrangementTrackEntry& value) {
                        return value.id == candidate.id;
                    });

                return entry != entries.end() && entry->slot == selectedSlot &&
                       candidate.monitored;
            });

        if (selected != snapshot.data.tracks.end())
            monitorMask |= slotBit(selectedSlot);
    }

    arrangementArmedMask.store(armedMask, std::memory_order_release);
    arrangementMonitorMask.store(monitorMask, std::memory_order_release);
}

void Session::refreshArrangementPlayback() {
    const std::lock_guard<std::mutex> playbackLock(arrangementPlaybackMutex);
    const auto snapshot = arrangementModel.snapshot();
    const auto entries = arrangementTrackEntries();

    refreshArrangementInputMasks();

    std::vector<arrangement::PlaybackTrackBinding> bindings;
    bindings.reserve(entries.size());

    for (const auto& entry : entries) bindings.push_back({entry.id, entry.slot});

    for (const auto& clip : snapshot.data.clips) {
        const auto* audio = std::get_if<arrangement::AudioClip>(&clip);
        if (audio == nullptr) continue;

        audioAssets.ensureReferenced(audio->assetId, audio->id, audio->trackId);
    }

    std::vector<arrangement::PlaybackAudioAsset> assets;
    const auto bindingsForPlayback = audioAssets.playbackBindings();
    assets.reserve(bindingsForPlayback.size());

    for (const auto& binding : bindingsForPlayback) {
        arrangement::PlaybackAudioAsset asset;
        asset.id = binding.id;
        asset.pcm = binding.pcm;
        assets.push_back(std::move(asset));
    }

    const int slotCount = engine != nullptr ? engine->getNumSlots() : getLogicalSlotCount();
    auto playbackSnapshot =
        arrangement::buildPlaybackSnapshot(snapshot.data, bindings, slotCount, assets);
    arrangementPlayback.publish(std::move(playbackSnapshot), isStreamActive());
}

bool Session::canStartArrangementPlayback(std::string& error) const {
    error.clear();

    if (!isArrangementActive()) return true;

    const auto status = getArrangementStatus();

    if (status.ready) return true;

    error = status.playbackError.empty() ? "arrangement is not ready"
                                         : "arrangement is not ready: " + status.playbackError;
    return false;
}

void Session::onArrangementSlotChanged(int slot) {
    (void)slot;
    refreshArrangementRenderState();
}

void Session::refreshArrangementRenderState() {
    if (arrangementMix == nullptr) return;

    refreshArrangementInputMasks();

    std::vector<int> requestedSlots;
    const bool active = arrangementActiveFlag.load(std::memory_order_acquire);

    {
        const std::lock_guard<std::mutex> lock(arrangementMutex);
        requestedSlots = arrangementRequestedSlots;
    }

    std::uint64_t readyMask = 0;

    if (active) {
        for (const int slot : requestedSlots) {
            const auto bit = slotBit(slot);

            if (bit == 0) continue;

            if (warmPool.isArrangementReady(slot) && !isSlotPluginFailed(slot)) readyMask |= bit;
        }
    }

    arrangementMix->setReadyMask(readyMask);
}

ArrangementStatus Session::getArrangementStatus() const {
    ArrangementStatus status;
    status.active = arrangementActiveFlag.load(std::memory_order_acquire);

    std::vector<int> requestedSlots;
    std::vector<int> warmSlots;
    std::vector<std::string> limitErrors;

    {
        const std::lock_guard<std::mutex> lock(arrangementMutex);
        requestedSlots = arrangementRequestedSlots;
        warmSlots = arrangementWarmSlots;
        limitErrors = arrangementLimitErrors;
    }

    const auto entries = arrangementTrackEntries();
    auto* pool = warmPool.getPool();
    const auto transport = transportControl.getTransport().snapshot();
    const auto domain = arrangementModel.snapshot();
    const bool transportPlaying = transport.playing;
    bool allReady = true;
    bool hasLoadingAssets = false;
    bool hasAssetErrors = false;
    std::string firstError;
    std::string firstLoadingAsset;
    std::vector<std::string> warmingNames;

    status.tracks.reserve(entries.size());

    for (const auto& entry : entries) {
        ArrangementTrackStatus track;
        track.index = entry.index;
        track.id = entry.id;
        track.name = entry.name;
        track.slot = entry.slot;

        const bool requested = containsSlot(requestedSlots, entry.slot);
        track.active = status.active && requested;

        if (track.active) {
            const bool overLimit = !containsSlot(warmSlots, entry.slot);

            if (overLimit) {
                track.error = entry.slot >= 0 && entry.slot < static_cast<int>(limitErrors.size())
                                  ? limitErrors[static_cast<std::size_t>(entry.slot)]
                                  : std::string("warm pool instance limit reached");

                if (track.error.empty()) track.error = "warm pool instance limit reached";
            } else {
                const bool warmFailed = pool != nullptr && pool->isFailed(entry.slot);
                const bool pluginFailed = isSlotPluginFailed(entry.slot);

                if (warmFailed)
                    track.error = pool->getSlotError(entry.slot).toStdString();
                else if (pluginFailed)
                    track.error = getSlotError(entry.slot).toStdString();

                if (track.error.empty() && warmPool.isArrangementReady(entry.slot)) {
                    track.ready = true;
                } else if (track.error.empty()) {
                    track.warming = true;
                }
            }

            track.processing =
                arrangementMix != nullptr && arrangementMix->isSlotProcessing(entry.slot);

            if (!track.error.empty() && firstError.empty())
                firstError = (track.name.empty() ? track.id : track.name) + ": " + track.error;

            if (track.error.empty() && !track.ready)
                warmingNames.push_back(track.name.empty() ? track.id : track.name);
        }

        if (engine != nullptr && entry.slot >= 0 && entry.slot < engine->getNumSlots())
            track.gain = engine->getSlot(entry.slot).getGain();

        const bool audioReaderSounding =
            entry.slot >= 0 && entry.slot < static_cast<int>(audioClipReaders.size()) &&
            audioClipReaders[static_cast<std::size_t>(entry.slot)] != nullptr &&
            audioClipReaders[static_cast<std::size_t>(entry.slot)]->isSounding();
        track.sounding = status.active && transportPlaying &&
                         (arrangementScheduler.isTrackSounding(entry.slot) || audioReaderSounding);
        track.debugNoteOns = arrangementScheduler.getDebugNoteOnCount(entry.slot);

        if (status.active) {
            for (const auto& clip : domain.data.clips) {
                if (clipTrackId(clip) != entry.id) continue;

                if (const auto* midiClip = std::get_if<arrangement::MidiClip>(&clip)) {
                    if (midiClip->muted) continue;
                    if (transport.positionTicks < midiClip->startTick) continue;
                    if (transport.positionTicks >= midiClip->startTick + midiClip->lengthTicks)
                        continue;

                    if (transportPlaying) track.activeClipIds.push_back(midiClip->id);
                    continue;
                }

                const auto* audioClip = std::get_if<arrangement::AudioClip>(&clip);
                if (audioClip == nullptr || audioClip->muted) continue;

                if (transportPlaying && transport.positionTicks >= audioClip->startTick &&
                    transport.positionTicks < audioClip->startTick + audioClip->lengthTicks)
                    track.activeClipIds.push_back(audioClip->id);

                std::string decodeStatus;
                std::string assetError;

                if (!audioAssets.getDecodeState(audioClip->assetId, decodeStatus, assetError)) {
                    decodeStatus = "error";
                    assetError =
                        "audio asset " + audioClip->assetId + " is not available in this project";
                }

                if (decodeStatus == "error") {
                    hasAssetErrors = true;
                    const auto message = "audio asset " + audioClip->assetId + ": " +
                                         (assetError.empty() ? "load failed" : assetError);

                    if (track.error.empty()) track.error = message;

                    if (firstError.empty())
                        firstError = (track.name.empty() ? track.id : track.name) + ": " + message;
                } else if (decodeStatus != "ready") {
                    hasLoadingAssets = true;

                    if (firstLoadingAsset.empty()) firstLoadingAsset = audioClip->assetId;
                }
            }
        }

        if (status.active && requested && !track.ready) allReady = false;

        status.tracks.push_back(std::move(track));
    }

    if (status.active && (hasAssetErrors || hasLoadingAssets)) allReady = false;

    status.ready = status.active && allReady;

    if (!status.active) {
        status.playbackState = "inactive";
    } else if (!firstError.empty()) {
        status.playbackState = "error";
        status.playbackError = firstError;
    } else if (hasLoadingAssets) {
        status.playbackState = "warming";
        status.playbackError = "loading audio assets: " + firstLoadingAsset;
    } else if (!status.ready) {
        status.playbackState = "warming";
        status.playbackError = "waiting for track instruments to warm up";

        if (!warmingNames.empty()) {
            for (std::size_t index = 0; index < warmingNames.size(); ++index) {
                if (index == 0)
                    status.playbackError += ": ";
                else
                    status.playbackError += ", ";

                status.playbackError += warmingNames[index];
            }
        }
    } else if (transportPlaying) {
        status.playbackState = "playing";
    } else {
        status.playbackState = "ready";
    }

    return status;
}

}  // namespace ihub
