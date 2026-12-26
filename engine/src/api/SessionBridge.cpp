#include "SessionBridge.h"

#include "Session.h"
#include "TrackBridge.h"
#include "arrangement/ArrangementCommands.h"

#include <algorithm>
#include <cmath>
#include <iterator>
#include <utility>

namespace Api {

namespace {
TransportState toTransportState(const AudioEngine::Transport::Snapshot& snapshot) noexcept {
    TransportState result;
    result.playing = snapshot.playing;
    result.bpm = snapshot.bpm;
    result.ppq = snapshot.ppq;
    result.positionSamples = snapshot.positionSamples;
    result.positionTicks = snapshot.positionTicks;
    result.loop.enabled = snapshot.loop.enabled;
    result.loop.startTick = snapshot.loop.startTick;
    result.loop.endTick = snapshot.loop.endTick;
    result.timeSignature.numerator = snapshot.timeSignature.numerator;
    result.timeSignature.denominator = snapshot.timeSignature.denominator;
    result.metronome = snapshot.metronome;
    result.countInBars = snapshot.countInBars;
    result.countingIn = snapshot.countingIn;
    result.countInBarsRemaining = snapshot.countInBarsRemaining;
    result.countInBeatsRemaining = snapshot.countInBeatsRemaining;
    result.bar = snapshot.bar;
    result.beat = snapshot.beat;
    result.sixteenth = snapshot.sixteenth;
    result.tapTempoBpm = snapshot.tapTempoBpm;
    return result;
}

double gainToDb(float gain) noexcept {
    if (gain <= 0.0f) return -60.0;

    return juce::jlimit(-60.0, 12.0, 20.0 * std::log10(static_cast<double>(gain)));
}

bool toSessionKind(const std::string& text, ihub::SessionSlotKind& kind) {
    if (text == "empty") {
        kind = ihub::SessionSlotKind::empty;
        return true;
    }

    if (text == "init-tone") {
        kind = ihub::SessionSlotKind::initTone;
        return true;
    }

    if (text == "sampler") {
        kind = ihub::SessionSlotKind::sampler;
        return true;
    }

    if (text == "plugin") {
        kind = ihub::SessionSlotKind::plugin;
        return true;
    }

    if (text == "audio-input") {
        kind = ihub::SessionSlotKind::audioInput;
        return true;
    }

    return false;
}

PatchInstrumentState toPatchInstrument(const ihub::SessionSlotConfig& slotConfig,
                                       const std::string& id) {
    PatchInstrumentState instrument;
    instrument.id = id.empty() ? slotConfig.name : id;
    instrument.name = slotConfig.name;
    instrument.kind = slotConfig.instrumentKind;
    instrument.pluginFormat = slotConfig.pluginFormat;
    instrument.pluginId = slotConfig.pluginId;
    instrument.pluginName = slotConfig.pluginName;
    instrument.pluginManufacturer = slotConfig.pluginManufacturer;
    instrument.pluginVersion = slotConfig.pluginVersion;
    instrument.samplePath = slotConfig.samplePath;
    return instrument;
}

FxChainState toFxChainState(const AudioEngine::FxChainSnapshot& snapshot) {
    FxChainState chain;
    chain.slot = snapshot.slot;
    chain.instrumentLatencySamples = snapshot.instrumentLatencySamples;
    chain.fxLatencySamples = snapshot.fxLatencySamples;
    chain.latencySamples = snapshot.latencySamples;
    chain.latencyMs = snapshot.latencyMs;
    chain.inserts.reserve(snapshot.inserts.size());

    for (const auto& insert : snapshot.inserts) {
        FxInsertState state;
        state.index = insert.index;
        state.type = AudioEngine::toString(insert.type);
        state.kind = insert.kind;
        state.id = insert.id;
        state.name = insert.name;
        state.bypassed = insert.bypassed;
        state.wet = static_cast<double>(insert.wet);
        state.latencySamples = insert.latencySamples;

        for (const auto& [key, value] : insert.parameters)
            state.parameters[key] = static_cast<double>(value);

        chain.inserts.push_back(std::move(state));
    }

    return chain;
}

bool toFxInsertConfig(const FxInsertRequest& request, AudioEngine::FxInsertConfig& config,
                      std::string& error) {
    AudioEngine::FxInsertType type;

    if (!AudioEngine::fxInsertTypeFromString(request.type, type)) {
        error = "unknown fx type: \"" + request.type + "\"";
        return false;
    }

    config = {};
    config.type = type;
    config.path = request.path.empty() ? request.id : request.path;
    config.id = request.id;
    config.name = request.name;
    config.bypassed = request.bypassed;
    config.wet = static_cast<float>(juce::jlimit(0.0, 1.0, request.wet));

    for (const auto& [key, value] : request.parameters)
        config.parameters[key] = static_cast<float>(value);

    return true;
}

struct FxCommandTarget {
    std::function<bool(const AudioEngine::FxInsertConfig&, int, AudioEngine::FxChainSnapshot&,
                       std::string&)>
        add;
    std::function<bool(const std::vector<AudioEngine::FxInsertConfig>&,
                       AudioEngine::FxChainSnapshot&, std::string&)>
        replace;
    std::function<bool(int, const AudioEngine::FxInsertPatch&, AudioEngine::FxChainSnapshot&,
                       std::string&)>
        update;
    std::function<bool(int, AudioEngine::FxChainSnapshot&, std::string&)> remove;
    std::function<bool(const std::vector<int>&, AudioEngine::FxChainSnapshot&, std::string&)>
        reorder;
    std::function<bool(AudioEngine::FxChainSnapshot&, std::string&)> clear;
};

bool applyFxCommandTo(const FxCommand& command, const FxCommandTarget& target,
                      AudioEngine::FxChainSnapshot& snapshot, FxChainState& chain,
                      std::string& error) {
    bool applied = false;

    switch (command.kind) {
        case FxCommandKind::add: {
            if (command.inserts.empty()) {
                error = "no insert was supplied";
                return false;
            }

            AudioEngine::FxInsertConfig config;

            if (!toFxInsertConfig(command.inserts.front(), config, error)) return false;

            applied = target.add(config, command.inserts.front().position, snapshot, error);
            break;
        }

        case FxCommandKind::replace: {
            std::vector<AudioEngine::FxInsertConfig> configs;
            configs.reserve(command.inserts.size());

            for (const auto& request : command.inserts) {
                AudioEngine::FxInsertConfig config;

                if (!toFxInsertConfig(request, config, error)) return false;

                configs.push_back(std::move(config));
            }

            applied = target.replace(configs, snapshot, error);
            break;
        }

        case FxCommandKind::update: {
            AudioEngine::FxInsertPatch patch;
            patch.name = command.update.name;
            patch.bypassed = command.update.bypassed;

            if (command.update.wet.has_value()) patch.wet = static_cast<float>(*command.update.wet);

            patch.position = command.update.position;

            if (command.update.parameters.has_value()) {
                std::map<std::string, float> parameters;

                for (const auto& [key, value] : *command.update.parameters)
                    parameters[key] = static_cast<float>(value);

                patch.parameters = std::move(parameters);
            }

            applied = target.update(command.index, patch, snapshot, error);
            break;
        }

        case FxCommandKind::remove:
            applied = target.remove(command.index, snapshot, error);
            break;

        case FxCommandKind::reorder:
            applied = target.reorder(command.order, snapshot, error);
            break;

        case FxCommandKind::clear:
            applied = target.clear(snapshot, error);
            break;
    }

    if (!applied) return false;

    chain = toFxChainState(snapshot);
    return true;
}

void notifyRecordingStopped(StateStore& state) {
    const bool producedClips = !state.getRecording().finalizedClips.empty();
    const bool dirty = state.getProjectState().dirty;

    if (producedClips || dirty) state.noteArrangementEdit();

    state.notifyChanged("recording", -1);

    if (producedClips) state.notifyChanged("arrangement", -1);
}
}  // namespace

void attachSession(StateStore& state, Server& server, ihub::Session& session) {
    state.setNumSlots(session.getNumSlots());
    state.setLayout(ihub::toString(session.getLayout()));

    const auto& slotConfigs = session.getSlotConfigs();
    const auto& trackConfigs = session.getConfig().tracks;
    const double sampleRate = session.getEngine().getSampleRate();

    const auto trackForSlot = [&trackConfigs](int slot) -> const ihub::SessionTrackConfig* {
        for (const auto& track : trackConfigs)
            if (track.slot == slot) return &track;

        return nullptr;
    };

    std::vector<FamilyState> families;

    for (int index = 0; index < state.getNumSlots(); ++index) {
        if (index < static_cast<int>(slotConfigs.size())) {
            const auto& slotConfig = slotConfigs[static_cast<std::size_t>(index)];
            const auto* track = trackForSlot(index);

            state.setSlotName(index, slotConfig.name);
            state.setSlotIdentity(
                index, track != nullptr ? track->id : "", track != nullptr ? track->name : "",
                track != nullptr ? track->id : "", track != nullptr ? track->name : "");
            state.setPatchInstrument(
                index, toPatchInstrument(slotConfig, track != nullptr ? track->id : ""));
            state.setPatchMix(index, gainToDb(slotConfig.gain), static_cast<double>(slotConfig.pan),
                              slotConfig.muted, slotConfig.solo, slotConfig.colorIndex);

            if (track != nullptr) {
                auto family = std::find_if(
                    families.begin(), families.end(),
                    [track](const FamilyState& candidate) { return candidate.id == track->id; });

                if (family == families.end()) {
                    FamilyState entry;
                    entry.id = track->id;
                    entry.name = track->name.empty() ? track->id : track->name;
                    families.push_back(std::move(entry));
                    family = std::prev(families.end());
                }

                PatchState patch;
                patch.slot = index;
                patch.id = track->id;
                patch.name = track->name.empty() ? slotConfig.name : track->name;
                patch.family = track->id;
                patch.familyName = track->name;
                family->patches.push_back(std::move(patch));
            }
        }

        state.setSlotLatency(index, session.getSlotLatencySamples(index), sampleRate);
    }

    state.setFamilyTree(std::move(families));

    state.setPatchHandler(
        [&session](int slot, const PatchState&, float gain) { session.setSlotGain(slot, gain); });

    state.setPatchSourceHandler(
        [&session](int slot, const PatchSourceRequest& request, std::string& error) {
            const auto& configs = session.getSlotConfigs();

            if (slot < 0 || slot >= static_cast<int>(configs.size())) {
                error = "slot is out of range";
                return false;
            }

            ihub::SessionSlotKind kind;

            if (!toSessionKind(request.kind, kind)) {
                error = "unknown source kind: " + request.kind;
                return false;
            }

            ihub::SessionSlotConfig source = configs[static_cast<std::size_t>(slot)];
            source.kind = kind;
            source.path = juce::String(request.path);
            source.frequency = request.frequency >= 20.0 ? request.frequency : source.frequency;
            source.inputChannel = request.inputChannel;
            source.instrumentKind = request.kind;
            source.pluginFormat = request.pluginFormat.empty() ? "VST3" : request.pluginFormat;
            source.pluginId = request.pluginId;
            source.pluginName = request.pluginName.empty() ? request.name : request.pluginName;
            source.pluginManufacturer = request.pluginManufacturer;
            source.pluginVersion = request.pluginVersion;
            source.samplePath = request.samplePath.empty() && request.kind == "sampler"
                                    ? request.path
                                    : request.samplePath;

            return session.setSlotSource(slot, source, error);
        });

    state.setPatchEditorHandlers(
        [&session](int slot, std::string& error) { return session.openEditor(slot, error); },
        [&session](int slot, std::string& error) { return session.closeEditor(slot, error); });

    session.setEditorClosedHook([&state](int slot) { state.notePatchEditorClosed(slot); });

    state.setPatchReloadHandler(
        [&session](int slot, std::string& error) { return session.reloadPlugin(slot, error); });

    state.setPatchStateCaptureHandler(
        [&session](int slot, PatchStateCapture& capture, std::string& error) {
            if (!session.capturePluginState(slot)) {
                error = "the patch has no resident plugin sound to save";
                return false;
            }

            capture.slot = slot;
            capture.captured = true;
            capture.sizeBytes = session.getPluginStateSize(slot);
            return true;
        });

    state.setFxHandlers(
        [&session](int slot, FxChainState& chain, std::string& error) {
            AudioEngine::FxChainSnapshot snapshot;

            if (!session.getSlotFxChain(slot, snapshot, error)) return false;

            chain = toFxChainState(snapshot);
            return true;
        },
        [&session, &state](int slot, const FxCommand& command, FxChainState& chain,
                           std::string& error) {
            AudioEngine::FxChainSnapshot snapshot;
            const FxCommandTarget target{
                [&session, slot](const AudioEngine::FxInsertConfig& insert, int position,
                                 AudioEngine::FxChainSnapshot& next, std::string& nextError) {
                    return session.addSlotFx(slot, insert, position, next, nextError);
                },
                [&session, slot](const std::vector<AudioEngine::FxInsertConfig>& inserts,
                                 AudioEngine::FxChainSnapshot& next, std::string& nextError) {
                    return session.replaceSlotFx(slot, inserts, next, nextError);
                },
                [&session, slot](int index, const AudioEngine::FxInsertPatch& patch,
                                 AudioEngine::FxChainSnapshot& next, std::string& nextError) {
                    return session.updateSlotFx(slot, index, patch, next, nextError);
                },
                [&session, slot](int index, AudioEngine::FxChainSnapshot& next,
                                 std::string& nextError) {
                    return session.removeSlotFx(slot, index, next, nextError);
                },
                [&session, slot](const std::vector<int>& order, AudioEngine::FxChainSnapshot& next,
                                 std::string& nextError) {
                    return session.reorderSlotFx(slot, order, next, nextError);
                },
                [&session, slot](AudioEngine::FxChainSnapshot& next, std::string& nextError) {
                    return session.clearSlotFx(slot, next, nextError);
                }};

            if (!applyFxCommandTo(command, target, snapshot, chain, error)) return false;

            state.setSlotLatency(slot, snapshot.latencySamples,
                                 session.getEngine().getSampleRate());
            return true;
        });

    state.setMasterFxHandlers(
        [&session](FxChainState& chain, std::string& error) {
            AudioEngine::FxChainSnapshot snapshot;

            if (!session.getMasterFxChain(snapshot, error)) return false;

            chain = toFxChainState(snapshot);
            return true;
        },
        [&session](const FxCommand& command, FxChainState& chain, std::string& error) {
            AudioEngine::FxChainSnapshot snapshot;
            const FxCommandTarget target{
                [&session](const AudioEngine::FxInsertConfig& insert, int position,
                           AudioEngine::FxChainSnapshot& next, std::string& nextError) {
                    return session.addMasterFx(insert, position, next, nextError);
                },
                [&session](const std::vector<AudioEngine::FxInsertConfig>& inserts,
                           AudioEngine::FxChainSnapshot& next, std::string& nextError) {
                    return session.replaceMasterFx(inserts, next, nextError);
                },
                [&session](int index, const AudioEngine::FxInsertPatch& patch,
                           AudioEngine::FxChainSnapshot& next, std::string& nextError) {
                    return session.updateMasterFx(index, patch, next, nextError);
                },
                [&session](int index, AudioEngine::FxChainSnapshot& next, std::string& nextError) {
                    return session.removeMasterFx(index, next, nextError);
                },
                [&session](const std::vector<int>& order, AudioEngine::FxChainSnapshot& next,
                           std::string& nextError) {
                    return session.reorderMasterFx(order, next, nextError);
                },
                [&session](AudioEngine::FxChainSnapshot& next, std::string& nextError) {
                    return session.clearMasterFx(next, nextError);
                }};

            return applyFxCommandTo(command, target, snapshot, chain, error);
        });

    session.setMasterGain(static_cast<float>(state.getSettings().masterGain));
    session.setMasterBalance(static_cast<float>(state.getSettings().masterBalance));
    state.setMasterGainHandler(
        [&session](double gain) { session.setMasterGain(static_cast<float>(gain)); });
    state.setMasterBalanceHandler(
        [&session](double balance) { session.setMasterBalance(static_cast<float>(balance)); });
    attachTrackState(state, session);

    state.setFxTunerProvider(
        [&session](int slot, int index, FxTunerState& tuner, std::string& error) {
            AudioEngine::FxTunerReading reading;

            if (!session.getSlotTunerReading(slot, index, reading, error)) return false;

            tuner.slot = slot;
            tuner.index = index;
            tuner.valid = reading.valid;
            tuner.frequencyHz = reading.frequencyHz;
            tuner.midiNote = reading.midiNote;
            tuner.cents = reading.cents;
            tuner.confidence = reading.confidence;
            tuner.levelDb = reading.levelDb;
            return true;
        });

    state.setFxSpectrumProvider(
        [&session](int slot, int index, FxSpectrumState& spectrum, std::string& error) {
            AudioEngine::FxSpectrumReading reading;

            if (!session.getSlotEqSpectrum(slot, index, reading, error)) return false;

            spectrum.slot = slot;
            spectrum.index = index;
            spectrum.minFrequencyHz = static_cast<double>(reading.minFrequencyHz);
            spectrum.maxFrequencyHz = static_cast<double>(reading.maxFrequencyHz);
            spectrum.bins.reserve(reading.bins.size());

            for (const float bin : reading.bins) spectrum.bins.push_back(static_cast<double>(bin));

            return true;
        });

    state.setFxMeterProvider(
        [&session](int slot, int index, FxMeterState& meter, std::string& error) {
            AudioEngine::FxMeterReading reading;

            if (!session.getSlotFxMeter(slot, index, reading, error)) return false;

            meter.slot = slot;
            meter.index = index;
            meter.gainReductionDb = static_cast<double>(reading.gainReductionDb);
            meter.open = reading.open;
            return true;
        });

    state.setArmHandler([&session](int slot) { session.armSlot(slot); });

    session.getTransport().setMetronome(state.getSettings().metronome);

    state.setTransportHandler([&session, &state](const TransportState& next, const juce::var& patch,
                                                 std::string& error, int& status) {
        auto& transport = session.getTransport();

        if (!patch.isObject()) return true;

        const auto* object = patch.getDynamicObject();

        if (object == nullptr) return true;

        if (object->hasProperty("playing") && !next.playing && session.isRecordingActive()) {
            std::string stopError;
            int stopStatus = 400;

            if (!session.stopRecording(false, stopError, stopStatus)) {
                error = stopError;
                status = stopStatus;
                return false;
            }

            notifyRecordingStopped(state);
        }

        if (object->hasProperty("playing") && next.playing) {
            if (!session.canStartArrangementPlayback(error)) {
                status = 409;
                return false;
            }
        }

        if (object->hasProperty("bpm")) {
            if (session.hasAudioClips() && std::abs(next.bpm - transport.getBpm()) > 1.0e-9) {
                status = 409;
                error =
                    "cannot change BPM while audio clips exist; audio plays at its recorded "
                    "tempo; delete audio clips to unlock tempo";
                return false;
            }

            transport.setBpm(next.bpm);
        }

        if (object->hasProperty("tapTempo") && static_cast<bool>(object->getProperty("tapTempo")) &&
            session.hasAudioClips()) {
            status = 409;
            error =
                "cannot change BPM while audio clips exist; audio plays at its recorded tempo; "
                "delete audio clips to unlock tempo";
            return false;
        }

        if (object->hasProperty("playing") && !next.playing) {
            session.allNotesOffPlugins();
        }

        if (object->hasProperty("loop")) {
            AudioEngine::Transport::LoopState loop;
            loop.enabled = next.loop.enabled;
            loop.startTick = next.loop.startTick;
            loop.endTick = next.loop.endTick;
            transport.setLoop(loop);
        }

        if (object->hasProperty("timeSignature"))
            transport.setTimeSignature(next.timeSignature.numerator,
                                       next.timeSignature.denominator);

        if (object->hasProperty("metronome")) transport.setMetronome(next.metronome);

        if (object->hasProperty("countInBars")) transport.setCountInBars(next.countInBars);

        if (object->hasProperty("ppq")) transport.setPpq(next.ppq);

        if (object->hasProperty("positionSamples"))
            transport.setPositionSamples(next.positionSamples);

        if (object->hasProperty("playing")) transport.setPlaying(next.playing);

        if (object->hasProperty("tapTempo")) {
            const auto tapValue = object->getProperty("tapTempo");

            if (static_cast<bool>(tapValue)) (void)transport.tap();
        }

        session.updateFxTransport();
        status = 200;
        error.clear();
        return true;
    });

    state.setSlotRuntimeProvider([&session](int slot) {
        SlotRuntimeState runtime;
        runtime.armed = session.getArmedSlot() == slot;
        runtime.gain = session.getSwitcher().getSlotGain(slot);
        runtime.state =
            AudioEngine::SlotSwitcher::toString(session.getSwitcher().getSlotState(slot));
        runtime.warmState = session.getWarmStateName(slot);
        runtime.warm = session.isSlotWarm(slot);
        runtime.editorOpen = session.isEditorOpen(slot);
        runtime.error = session.getSlotError(slot).toStdString();
        return runtime;
    });

    session.setSlotStateObserver([&state, lifetime = state.getLifetime()](int slot) {
        const std::lock_guard<std::mutex> lock(lifetime->mutex);

        if (!lifetime->alive) return;

        state.notifyChanged("warm", slot);
    });

    session.setPageStatusObserver([&state, lifetime = state.getLifetime()] {
        const std::lock_guard<std::mutex> lock(lifetime->mutex);

        if (!lifetime->alive) return;

        state.notifyChanged("page", -1);
    });

    state.setPluginPageProvider([&session] { return session.getPluginPageStatuses(); });

    state.setPageRestartHandler([&session](const std::string& page, std::string& error) {
        return session.restartPluginPage(page, error);
    });

    state.setDetachHandler([&session, &state, &server] {
        server.setProgressHandler({});
        session.setSlotStateObserver({});
        session.setPageStatusObserver({});
        state.setFxTunerProvider({});
        state.setFxSpectrumProvider({});
        state.setFxMeterProvider({});
        state.setMasterFxHandlers({}, {});
        state.setMasterGainHandler({});
        state.setMasterBalanceHandler({});
        state.setArrangementProvider({});
        state.setArrangementActiveHandler({});
        state.setArrangementSnapshotProvider({});
        state.setArrangementMutationHandler({});
        state.setRecordingProvider({});
        state.setRecordingStartHandler({});
        state.setRecordingStopHandler({});
        state.setRecordingAssetSummaryProvider({});
        state.setRecordingAssetProvider({});
        state.setRecordingSpoolProvider({});
        state.setRecordingSpoolReloadHandler({});
        state.setRecordingSpoolRecoverHandler({});
        state.setRecordingSpoolDiscardHandler({});
        state.setTrackMidiInputHandler({});
        state.setTrackMidiActivityProvider({});
    });

    state.setTransportProvider([&session] {
        auto transport = toTransportState(session.getTransport().snapshot());
        const auto recording = session.getRecordingStatus();
        transport.recording = recording.active;
        transport.recordingTracks = recording.armedTrackIds;
        transport.tempoLocked = session.hasAudioClips();
        return transport;
    });

    state.setArrangementProvider([&session] {
        const auto status = session.getArrangementStatus();
        const auto domain = session.getArrangementModel().snapshot();
        ArrangementState arrangement;
        arrangement.active = status.active;
        arrangement.ready = status.ready;
        arrangement.playbackState = status.playbackState;
        arrangement.playbackError = status.playbackError;
        arrangement.revision = domain.revision;
        arrangement.canUndo = domain.canUndo;
        arrangement.canRedo = domain.canRedo;
        arrangement.clipCount = static_cast<int>(domain.data.clips.size());
        arrangement.audioAssets = session.getAudioAssetSummaries();
        arrangement.tracks.reserve(status.tracks.size());

        for (const auto& source : status.tracks) {
            ArrangementTrackState track;
            track.index = source.index;
            track.id = source.id;
            track.name = source.name;
            track.slot = source.slot;
            track.active = source.active;
            track.ready = source.ready;
            track.warming = source.warming;
            track.processing = source.processing;
            track.sounding = source.sounding;
            track.debugNoteOns = source.debugNoteOns;
            track.gain = source.gain;
            track.error = source.error;
            track.activeClipIds = source.activeClipIds;

            const auto found =
                std::find_if(domain.data.tracks.begin(), domain.data.tracks.end(),
                             [&source](const ihub::arrangement::TrackArrangement& candidate) {
                                 return candidate.id == source.id;
                             });

            if (found != domain.data.tracks.end()) {
                track.armed = found->armed;
                track.monitored = found->monitored;
                track.recordMode = ihub::arrangement::toString(found->recordMode);
                track.overdub = found->overdub;
            }

            arrangement.tracks.push_back(std::move(track));
        }

        return arrangement;
    });

    state.setArrangementActiveHandler([&session, &state](bool active, std::string& error) {
        if (!active && session.isRecordingActive()) {
            std::string stopError;
            int stopStatus = 400;

            if (!session.stopRecording(true, stopError, stopStatus)) {
                error = stopError;
                return false;
            }

            notifyRecordingStopped(state);
            state.notifyChanged("transport", -1);
        }

        return session.setArrangementActive(active, error);
    });

    state.setArrangementSnapshotProvider(
        [&session] { return session.getArrangementModel().snapshot(); });

    state.setArrangementMutationHandler([&session, &state](
                                            const std::string& operation,
                                            const std::string& targetId,
                                            const std::string& secondaryId, const juce::var& body,
                                            ihub::arrangement::ArrangementSnapshot& snapshot,
                                            std::string& error, int& status) {
        const auto* object = body.isObject() ? body.getDynamicObject() : nullptr;

        if (session.isRecordingActive()) {
            status = 409;
            error =
                "cannot edit the arrangement while recording is in progress; stop recording "
                "first";
            return false;
        }

        if (operation == "patch-track" && object != nullptr) {
            const auto* armed = object->getProperties().getVarPointer("armed");

            if (armed != nullptr && armed->isBool() && static_cast<bool>(*armed)) {
                const auto arrangementStatus = session.getArrangementStatus();

                if (!arrangementStatus.active) {
                    status = 409;
                    error = "arrangement is not active; activate arrangement before arming tracks";
                    return false;
                }

                if (!arrangementStatus.ready) {
                    status = 409;
                    error = arrangementStatus.playbackError.empty()
                                ? "arrangement is not ready"
                                : "arrangement is not ready: " + arrangementStatus.playbackError;
                    return false;
                }
            }
        }

        const auto beforeData = session.getArrangementModel().snapshot().data;
        const ihub::arrangement::ArrangementDataValidator validator =
            [&session, &beforeData](const ihub::arrangement::ArrangementData& data,
                                    std::string& validationError) {
                for (const auto& clip : data.clips) {
                    const auto* audio = std::get_if<ihub::arrangement::AudioClip>(&clip);
                    if (audio == nullptr) continue;

                    const auto existing =
                        std::find_if(beforeData.clips.begin(), beforeData.clips.end(),
                                     [audio](const ihub::arrangement::Clip& candidate) {
                                         return ihub::arrangement::clipId(candidate) == audio->id;
                                     });

                    if (existing != beforeData.clips.end()) {
                        const auto* previous =
                            std::get_if<ihub::arrangement::AudioClip>(&*existing);

                        if (previous != nullptr && *previous == *audio) continue;
                    }

                    ihub::recording::AudioAsset asset;

                    if (!session.getAudioAsset(audio->assetId, asset)) continue;

                    const auto assetLength = asset.summary.lengthSamples;
                    if (assetLength <= 0) continue;

                    if (audio->sourceOffsetSamples > assetLength ||
                        audio->lengthSamples > assetLength - audio->sourceOffsetSamples) {
                        validationError =
                            "clip " + audio->id + ": sourceOffsetSamples + lengthSamples (" +
                            std::to_string(audio->sourceOffsetSamples + audio->lengthSamples) +
                            ") exceeds audio asset " + audio->assetId + " length " +
                            std::to_string(assetLength);
                        return false;
                    }
                }

                return true;
            };

        if (!ihub::arrangement::applyArrangementCommand(session.getArrangementModel(), operation,
                                                        targetId, secondaryId, body, snapshot,
                                                        error, status, validator))
            return false;

        if (operation == "patch-track" || operation == "patch-settings")
            session.clearRecordingError();

        session.refreshArrangementPlayback();
        state.noteArrangementEdit();
        state.notifyChanged("arrangement", -1);
        return true;
    });

    state.setRecordingProvider([&session] { return session.getRecordingStatus(); });

    state.setRecordingAssetSummaryProvider([&session] { return session.getAudioAssetSummaries(); });

    state.setRecordingAssetProvider([&session](const std::string& assetId,
                                               ihub::recording::AudioAsset& asset,
                                               std::string& error) {
        if (session.getAudioAsset(assetId, asset)) return true;

        error = "unknown audio asset: " + assetId;
        return false;
    });

    state.setRecordingSpoolProvider([&session] { return session.getSpoolState(); });

    state.setRecordingSpoolReloadHandler(
        [&session](ihub::recording::SpoolState& spool, std::string& error) {
            spool = session.reloadSpoolState();
            error.clear();
            return true;
        });

    state.setRecordingSpoolRecoverHandler(
        [&session, &state](const std::string& takeId, std::string& error, int& status) {
            if (!session.recoverSpoolTake(takeId, error, status)) return false;

            state.noteArrangementEdit();
            state.notifyChanged("arrangement", -1);
            state.notifyChanged("recording", -1);
            return true;
        });

    state.setRecordingSpoolDiscardHandler(
        [&session, &state](const std::string& takeId, std::string& error, int& status) {
            if (!session.discardSpoolTake(takeId, error, status)) return false;

            state.notifyChanged("recording", -1);
            return true;
        });

    state.setRecordingStartHandler([&session, &state](std::string& error, int& status) {
        const bool started = session.startRecording(error, status);

        if (!started) state.notifyChanged("recording", -1);

        return started;
    });

    state.setRecordingStopHandler([&session, &state](std::string& error, int& status) {
        const bool stopped = session.stopRecording(true, error, status);

        if (!stopped) {
            state.notifyChanged("recording", -1);
            return false;
        }

        notifyRecordingStopped(state);
        return true;
    });

    const auto lastRecordingNotify = std::make_shared<juce::int64>(0);
    server.setProgressHandler([&session, &state, &server, lastRecordingNotify] {
        if (session.pollAudioAssets()) {
            state.notifyChanged("arrangement", -1);
            state.notifyChanged("recording", -1);
        }

        server.publishRecordingLive(session.getLiveRecordingPreview());

        if (!session.pollRecording()) return;

        const auto now = static_cast<juce::int64>(juce::Time::getMillisecondCounter());

        if (now - *lastRecordingNotify < 200) return;

        *lastRecordingNotify = now;
        state.notifyChanged("recording", -1);
    });

    server.setMeterProvider([&session, &state] {
        MeterFrame frame;
        frame.timestampMs = state.getUptimeMs();
        frame.masterPeak = session.getMasterMeterPeak();

        const auto transport = session.getTransport().snapshot();
        frame.transport.playing = transport.playing;
        frame.transport.countingIn = transport.countingIn;
        frame.transport.bpm = transport.bpm;
        frame.transport.positionTicks =
            transport.ppq * static_cast<double>(AudioEngine::Transport::ppqTicksPerQuarterNote);
        frame.transport.loopEnabled = transport.loop.enabled;
        frame.transport.loopStartTick = static_cast<double>(transport.loop.startTick);
        frame.transport.loopEndTick = static_cast<double>(transport.loop.endTick);

        const int slots = session.getNumSlots();
        const int armed = session.getArmedSlot();

        frame.slots.reserve(static_cast<std::size_t>(juce::jmax(0, slots)));

        for (int index = 0; index < slots; ++index) {
            SlotMeter meter;
            meter.slot = index;
            meter.peak = session.getSlotMeterPeak(index);
            meter.gain = session.getSwitcher().getSlotGain(index);
            meter.armed = index == armed;
            frame.slots.push_back(meter);
        }

        return frame;
    });

    const int armed = session.getArmedSlot();

    if (armed >= 0) (void)state.setArmedSlot(armed);
}

}  // namespace Api
