#include "ProjectCapture.h"

#include "PatchColours.h"
#include "ProjectSession.h"
#include "Session.h"
#include "TrackLayoutSave.h"
#include "api/StateStore.h"

#include <algorithm>
#include <string>
#include <utility>

namespace ihub::app {

namespace {

project::SourceKind toSourceKind(SessionSlotKind kind) noexcept {
    switch (kind) {
        case SessionSlotKind::empty:
            return project::SourceKind::empty;
        case SessionSlotKind::initTone:
            return project::SourceKind::initTone;
        case SessionSlotKind::sampler:
            return project::SourceKind::sampler;
        case SessionSlotKind::plugin:
            return project::SourceKind::plugin;
        case SessionSlotKind::audioInput:
            return project::SourceKind::audioInput;
    }

    return project::SourceKind::empty;
}

project::SourceKind serializedSourceKind(const SessionSlotConfig& source) noexcept {
    project::SourceKind kind = project::SourceKind::empty;

    if (!source.instrumentKind.empty() &&
        project::sourceKindFromString(source.instrumentKind, kind))
        return kind;

    return toSourceKind(source.kind);
}

void preservePluginStateChunk(project::SetFile& destination, const project::SetFile& base,
                              const std::string& uuid) {
    if (uuid.empty() || destination.findPluginState(uuid) != nullptr) return;

    const auto* chunk = base.findPluginState(uuid);

    if (chunk != nullptr) destination.pluginStates.push_back(*chunk);
}

void preserveFxPluginState(project::FxConfig& fx, const project::FxConfig* baseFx,
                           project::SetFile& destination, const project::SetFile& base) {
    if (baseFx == nullptr || fx.kind != project::FxKind::plugin ||
        baseFx->kind != project::FxKind::plugin)
        return;

    if (baseFx->pluginState.empty() || fx.id != baseFx->id) return;

    fx.pluginState = baseFx->pluginState;
    preservePluginStateChunk(destination, base, baseFx->pluginState);
}

bool wasActive(const project::SetFile& base, int slot) noexcept {
    return std::any_of(base.slots.begin(), base.slots.end(),
                       [slot](const project::SlotConfig& candidate) {
                           return candidate.index == slot && candidate.active;
                       });
}

project::FxConfig toFxConfig(const AudioEngine::FxInsertSnapshot& insert) {
    project::FxConfig fx;
    fx.kind = insert.type == AudioEngine::FxInsertType::vst3 ? project::FxKind::plugin
                                                             : project::FxKind::builtin;
    fx.type = AudioEngine::toString(insert.type);
    fx.id = insert.id;
    fx.name = insert.name;
    fx.bypassed = insert.bypassed;
    fx.parameters = insert.parameters;

    if (insert.wet < 1.0f) fx.parameters["wet"] = insert.wet;

    return fx;
}

std::string pluginStateIdForSlot(int slot) { return "slot-" + std::to_string(slot); }

}  // namespace

bool captureProject(ihub::Session& session, const Api::StateStore& state,
                    const project::SetFile& base, const std::vector<int>& touchedSlots,
                    const juce::File& targetFile, project::SetFile& destination,
                    juce::String& error) {
    for (const int slot : touchedSlots) {
        if (slot >= 0) (void)session.capturePluginState(slot);
    }

    project::SetFile set;
    set.name = base.name.empty() ? "Untitled Set" : base.name;
    set.notes = base.notes;

    std::string resolvedMappingYaml;

    if (!resolveProjectMappingYaml(base, resolvedMappingYaml, error)) return false;

    set.mappingYaml = resolvedMappingYaml;

    if (state.getLayout() == "tracks" &&
        !saveTrackLayoutToMapping(resolvedMappingYaml, state.getTracks(), set.mappingYaml, error))
        return false;

    const auto sources = session.copySourceConfigs();
    const auto tracks = state.getTracks();
    const int numSlots = juce::jmin(static_cast<int>(sources.size()), state.getNumSlots());

    set.slots.reserve(static_cast<std::size_t>(juce::jmax(0, numSlots)));

    for (int index = 0; index < numSlots; ++index) {
        const auto source = sources[static_cast<std::size_t>(index)];
        const auto patch = state.getPatch(index);
        const project::SlotConfig* baseSlot = nullptr;

        for (const auto& candidate : base.slots)
            if (candidate.index == index) {
                baseSlot = &candidate;
                break;
            }

        project::SlotConfig slot;
        slot.index = index;
        slot.name = patch.instrument.name.empty() ? patch.name : patch.instrument.name;
        slot.setVolumeDb(static_cast<float>(patch.volumeDb));
        slot.pan = static_cast<float>(patch.pan);
        slot.muted = patch.mute;
        slot.solo = patch.solo;
        slot.colorIndex = patch.colorIndex;
        slot.colour = baseSlot != nullptr && baseSlot->colorIndex == patch.colorIndex &&
                              project::isValidSlotColour(baseSlot->colour)
                          ? baseSlot->colour
                          : colourForIndex(patch.colorIndex);
        slot.active = wasActive(base, index);
        slot.instrument.gain = slot.gain;
        slot.midiInput = source.midiInput;

        for (const auto& track : tracks) {
            if (track.slot != index) continue;

            slot.midiInput = track.midiInput;
            break;
        }

        slot.instrument.kind = serializedSourceKind(source);
        slot.instrument.id = patch.instrument.id.empty() ? patch.id : patch.instrument.id;
        slot.instrument.name = slot.name;
        slot.instrument.pluginFormat =
            patch.instrument.pluginFormat.empty()
                ? (source.pluginFormat.empty() ? "VST3" : source.pluginFormat)
                : patch.instrument.pluginFormat;
        slot.instrument.pluginId =
            patch.instrument.pluginId.empty() ? source.pluginId : patch.instrument.pluginId;
        slot.instrument.pluginName =
            patch.instrument.pluginName.empty() ? source.pluginName : patch.instrument.pluginName;
        slot.instrument.pluginManufacturer = patch.instrument.pluginManufacturer.empty()
                                                 ? source.pluginManufacturer
                                                 : patch.instrument.pluginManufacturer;
        slot.instrument.pluginVersion = patch.instrument.pluginVersion.empty()
                                            ? source.pluginVersion
                                            : patch.instrument.pluginVersion;
        slot.instrument.samplePath =
            patch.instrument.samplePath.empty() ? source.samplePath : patch.instrument.samplePath;
        slot.instrument.inputChannel = source.inputChannel;

        if (source.kind == SessionSlotKind::plugin)
            slot.instrument.pluginPath = source.path.toStdString();
        else if (source.kind == SessionSlotKind::sampler && slot.instrument.samplePath.empty())
            slot.instrument.samplePath = source.path.toStdString();

        AudioEngine::FxChainSnapshot chain;
        std::string chainError;

        if (!session.getSlotFxChain(index, chain, chainError)) {
            error = "could not read the FX chain for slot " + juce::String(index) + ": " +
                    juce::String(chainError);
            return false;
        }

        for (std::size_t fxIndex = 0; fxIndex < chain.inserts.size(); ++fxIndex) {
            auto fx = toFxConfig(chain.inserts[fxIndex]);
            const project::FxConfig* baseFx =
                baseSlot != nullptr && fxIndex < baseSlot->fxChain.size()
                    ? &baseSlot->fxChain[fxIndex]
                    : nullptr;
            preserveFxPluginState(fx, baseFx, set, base);
            slot.fxChain.push_back(std::move(fx));
        }

        if (slot.instrument.kind == project::SourceKind::plugin) {
            bool captured = false;

            if (source.kind == SessionSlotKind::plugin) {
                juce::MemoryBlock data;

                if (session.copyPluginStateData(index, data)) {
                    project::PluginStateChunk chunk;
                    chunk.uuid = pluginStateIdForSlot(index);
                    chunk.format = slot.instrument.pluginFormat;
                    chunk.pluginId = slot.instrument.pluginId;
                    chunk.name = slot.instrument.pluginName;
                    chunk.manufacturer = slot.instrument.pluginManufacturer;
                    chunk.version = slot.instrument.pluginVersion;
                    chunk.data = std::move(data);

                    slot.instrument.pluginState = chunk.uuid;
                    set.pluginStates.push_back(std::move(chunk));
                    captured = true;
                }
            }

            if (!captured && baseSlot != nullptr &&
                baseSlot->instrument.kind == project::SourceKind::plugin &&
                !baseSlot->instrument.pluginState.empty()) {
                slot.instrument.pluginState = baseSlot->instrument.pluginState;
                preservePluginStateChunk(set, base, baseSlot->instrument.pluginState);
            } else if (!captured) {
                slot.instrument.pluginState.clear();
            }
        }

        set.slots.push_back(std::move(slot));
    }

    AudioEngine::FxChainSnapshot masterChain;
    std::string masterChainError;

    if (!session.getMasterFxChain(masterChain, masterChainError)) {
        error = "could not read the master FX chain: " + juce::String(masterChainError);
        return false;
    }

    set.masterFxChain.reserve(masterChain.inserts.size());

    for (std::size_t fxIndex = 0; fxIndex < masterChain.inserts.size(); ++fxIndex) {
        auto fx = toFxConfig(masterChain.inserts[fxIndex]);
        const project::FxConfig* baseFx =
            fxIndex < base.masterFxChain.size() ? &base.masterFxChain[fxIndex] : nullptr;
        preserveFxPluginState(fx, baseFx, set, base);
        set.masterFxChain.push_back(std::move(fx));
    }

    const auto transport = session.getTransport().snapshot();
    set.transport.bpm = transport.bpm;
    set.transport.positionPpq = transport.ppq;
    set.transport.playing = transport.playing;
    set.transport.loop.enabled = transport.loop.enabled;
    set.transport.loop.startTick = transport.loop.startTick;
    set.transport.loop.endTick = transport.loop.endTick;
    set.transport.timeSignature.numerator = transport.timeSignature.numerator;
    set.transport.timeSignature.denominator = transport.timeSignature.denominator;
    set.transport.metronome = transport.metronome;
    set.transport.countInBars = transport.countInBars;
    set.arrangement = session.getArrangementModel().snapshot().data;

    std::string mediaError;

    if (!session.captureAudioAssetsForProject(targetFile.getFullPathName().toStdString(),
                                              set.audioAssets, mediaError)) {
        error = juce::String(mediaError);
        return false;
    }

    if (!set.validate(error)) return false;

    destination = std::move(set);
    error.clear();
    return true;
}

}  // namespace ihub::app
