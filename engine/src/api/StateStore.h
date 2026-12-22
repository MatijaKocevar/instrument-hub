#pragma once

#include "arrangement/ArrangementModel.h"
#include "recording/AudioAssetTypes.h"
#include "recording/SpoolTypes.h"
#include "state/ArrangementState.h"
#include "state/AudioState.h"
#include "state/FxState.h"
#include "state/LiveState.h"
#include "state/MidiState.h"
#include "state/PatchState.h"
#include "state/PluginPageState.h"
#include "state/PluginState.h"
#include "state/RecordingState.h"
#include "state/TrackState.h"
#include "state/TransportState.h"

#include <juce_core/juce_core.h>

#include <atomic>
#include <chrono>
#include <functional>
#include <memory>
#include <mutex>
#include <string>
#include <vector>

namespace ihub::settings {
class SettingsStore;
}

namespace Api {

class StateStore {
public:
    struct Lifetime {
        std::mutex mutex;
        bool alive = true;
    };

    explicit StateStore(int numSlots = 64, ihub::settings::SettingsStore* settingsStore = nullptr);
    ~StateStore();

    int getArmedSlot() const noexcept;

    std::uint64_t getRevision() const noexcept;

    std::shared_ptr<Lifetime> getLifetime() const noexcept;

    void notifyChanged(const char* kind, int slot = -1);

    bool setArmedSlot(int slot);

    using ArmHandler = std::function<void(int slot)>;
    void setArmHandler(ArmHandler handler);

    SettingsState getSettings() const;
    bool updateSettings(const juce::var& patch, std::string& error);

    ihub::settings::SettingsStore* getSettingsStore() const noexcept;
    bool persistAccountSettings(bool lanEnabled, const std::string& pairingToken);

    TransportState getTransport() const;
    bool updateTransport(const juce::var& patch, std::string& error, int& status);

    using TransportHandler = std::function<bool(const TransportState& next, const juce::var& patch,
                                                std::string& error, int& status)>;
    void setTransportHandler(TransportHandler handler);

    void setTransportProvider(TransportProvider provider);

    void setArrangementProvider(ArrangementStateProvider provider);
    ArrangementState getArrangement() const;

    using ArrangementActiveHandler = std::function<bool(bool active, std::string& error)>;
    void setArrangementActiveHandler(ArrangementActiveHandler handler);
    bool setArrangementActive(bool active, std::string& error);

    using ArrangementSnapshotProvider = std::function<ihub::arrangement::ArrangementSnapshot()>;
    void setArrangementSnapshotProvider(ArrangementSnapshotProvider provider);
    ihub::arrangement::ArrangementSnapshot getArrangementSnapshot() const;

    using ArrangementMutationHandler = std::function<bool(
        const std::string& operation, const std::string& targetId, const std::string& secondaryId,
        const juce::var& body, ihub::arrangement::ArrangementSnapshot& snapshot, std::string& error,
        int& status)>;
    void setArrangementMutationHandler(ArrangementMutationHandler handler);
    bool applyArrangementMutation(const std::string& operation, const std::string& targetId,
                                  const std::string& secondaryId, const juce::var& body,
                                  ihub::arrangement::ArrangementSnapshot& snapshot,
                                  std::string& error, int& status);

    void noteArrangementEdit();

    void setRecordingProvider(RecordingProvider provider);
    RecordingState getRecording() const;

    void setRecordingStartHandler(RecordingActionHandler handler);
    bool startRecording(std::string& error, int& status);

    void setRecordingStopHandler(RecordingActionHandler handler);
    bool stopRecording(std::string& error, int& status);

    void setRecordingAssetSummaryProvider(RecordingAssetSummaryProvider provider);
    std::vector<ihub::recording::AudioAssetSummary> getRecordingAssetSummaries() const;

    void setRecordingAssetProvider(RecordingAssetProvider provider);
    bool getRecordingAsset(const std::string& assetId, ihub::recording::AudioAsset& out,
                           std::string& error) const;

    void setRecordingSpoolProvider(RecordingSpoolProvider provider);
    ihub::recording::SpoolState getRecordingSpool() const;

    void setRecordingSpoolReloadHandler(RecordingSpoolReloadHandler handler);
    bool reloadRecordingSpool(ihub::recording::SpoolState& out, std::string& error);

    void setRecordingSpoolRecoverHandler(RecordingSpoolTakeHandler handler);
    bool recoverRecordingSpoolTake(const std::string& takeId, std::string& error, int& status);

    void setRecordingSpoolDiscardHandler(RecordingSpoolTakeHandler handler);
    bool discardRecordingSpoolTake(const std::string& takeId, std::string& error, int& status);

    void setSlotRuntimeProvider(SlotRuntimeProvider provider);

    ProjectSaveState getProjectState() const;
    void setProjectStateProvider(ProjectStateProvider provider);
    void notifyProjectStateChanged();
    void notePluginStateEdit(int slot);

    using ChangeHandler = std::function<void(const char* kind, int slot)>;
    void setChangeHandler(ChangeHandler handler);

    using EditHandler = std::function<void(const char* kind, int slot)>;
    void setEditHandler(EditHandler handler);

    using DetachHandler = std::function<void()>;
    void setDetachHandler(DetachHandler handler);

    int getNumSlots() const noexcept;
    void setNumSlots(int newNumSlots);
    void setLayout(std::string newLayout);
    std::string getLayout() const;
    void setTracks(std::vector<TrackConfig> tracks);
    std::vector<TrackConfig> getTracks() const;

    bool selectTrack(int index, std::string& error);
    bool renameTrack(int index, const std::string& name, std::string& error);
    bool setTrackGain(int index, double gain, std::string& error);
    bool setTrackVolumeStep(int index, int step, std::string& error);
    bool toggleTrackFx(int index, int hot, std::string& error);
    bool assignTrackFx(int index, int hot, const std::string& insertId, std::string& error);

    using MidiSourceValidator = std::function<bool(const std::string& sourceId)>;
    void setMidiSourceValidator(MidiSourceValidator validator);
    bool validateTrackMidiInput(const ihub::MidiInputRoute& route, std::string& error) const;
    bool setTrackMidiInput(int index, const ihub::MidiInputRoute& route, std::string& error);

    using TrackMidiInputHandler = std::function<void(int slot, const ihub::MidiInputRoute& route)>;
    void setTrackMidiInputHandler(TrackMidiInputHandler handler);

    using TrackMidiActivityProvider = std::function<TrackMidiActivityState(int slot)>;
    void setTrackMidiActivityProvider(TrackMidiActivityProvider provider);

    using TrackGainHandler = std::function<void(int slot, float gain)>;
    void setTrackGainHandler(TrackGainHandler handler);
    void setSlotName(int slot, std::string name);
    void setSlotIdentity(int slot, std::string family, std::string familyName, std::string patch,
                         std::string patchName);

    void setSlotLatency(int slot, int samples, double sampleRate);

    void setFamilyTree(std::vector<FamilyState> tree);
    std::vector<FamilyState> getFamilyTree() const;

    void setPatchInstrument(int slot, PatchInstrumentState instrument);

    void setPatchMix(int slot, double volumeDb, double pan, bool mute, bool solo, int colorIndex);

    PatchState getPatch(int slot) const;

    bool updatePatch(int slot, const juce::var& patch, std::string& error);

    using PatchSourceHandler =
        std::function<bool(int slot, const PatchSourceRequest& source, std::string& error)>;
    void setPatchSourceHandler(PatchSourceHandler handler);

    bool applyPatchSource(int slot, const PatchSourceRequest& source, std::string& error);

    using PatchEditorHandler = std::function<bool(int slot, std::string& error)>;
    void setPatchEditorHandlers(PatchEditorHandler openEditor, PatchEditorHandler closeEditor);

    bool openPatchEditor(int slot, std::string& error);

    bool closePatchEditor(int slot, std::string& error);

    void notePatchEditorClosed(int slot);

    using PatchReloadHandler = std::function<bool(int slot, std::string& error)>;
    void setPatchReloadHandler(PatchReloadHandler handler);

    bool reloadPatch(int slot, std::string& error);

    using PageRestartHandler = std::function<bool(const std::string& page, std::string& error)>;
    void setPageRestartHandler(PageRestartHandler handler);
    bool restartPage(const std::string& page, std::string& error);

    void setPluginPageProvider(PluginPageProvider provider);
    std::vector<PluginPageStatus> getPluginPageStatuses() const;

    using PatchStateCaptureHandler =
        std::function<bool(int slot, PatchStateCapture& capture, std::string& error)>;
    void setPatchStateCaptureHandler(PatchStateCaptureHandler handler);

    bool capturePatchState(int slot, PatchStateCapture& capture, std::string& error);

    using PatchHandler = std::function<void(int slot, const PatchState& patch, float gain)>;
    void setPatchHandler(PatchHandler handler);

    void setFxHandlers(FxChainProvider provider, FxCommandHandler handler);

    void setFxTunerProvider(FxTunerProvider provider);

    void setFxMeterProvider(FxMeterProvider provider);

    void setMasterFxHandlers(MasterFxChainProvider provider, MasterFxCommandHandler handler);

    void setMasterGainHandler(MasterGainHandler handler);

    void setMasterBalanceHandler(MasterBalanceHandler handler);

    void setMasterLimiterThresholdHandler(MasterLimiterThresholdHandler handler);

    bool getFxChain(int slot, FxChainState& chain, std::string& error) const;

    bool getFxTuner(int slot, int index, FxTunerState& tuner, std::string& error) const;

    bool getFxMeter(int slot, int index, FxMeterState& meter, std::string& error) const;

    bool applyFxCommand(int slot, const FxCommand& command, FxChainState& chain,
                        std::string& error);

    bool getMasterFxChain(FxChainState& chain, std::string& error) const;

    bool applyMasterFxCommand(const FxCommand& command, FxChainState& chain, std::string& error);

    StateSnapshot snapshot() const;
    double getUptimeMs() const noexcept;

private:
    struct PatchMixState {
        double volumeDb = 0.0;
        double pan = 0.0;
        bool mute = false;
        bool solo = false;
        int colorIndex = 0;
    };

    PatchState makePatchLocked(int slot) const;
    void collectEffectiveGainsLocked(const std::vector<PatchMixState>& mixes,
                                     std::vector<float>& gains) const;
    void notifyEdited(const char* kind, int slot);

    void loadStoredSettings();
    bool persistMixerSettings(const SettingsState& next, std::string& error);

    mutable std::mutex mutex;

    std::atomic<int> numSlots;
    std::string layout = "tracks";
    ihub::settings::SettingsStore* const settingsStore;
    int armedSlot = -1;
    std::vector<std::string> slotNames;
    std::vector<std::string> slotFamilies;
    std::vector<std::string> slotFamilyNames;
    std::vector<std::string> slotPatches;
    std::vector<std::string> slotPatchNames;
    std::vector<int> slotLatencySamples;
    std::vector<double> slotLatencyMs;
    std::vector<PatchInstrumentState> slotInstruments;
    std::vector<PatchMixState> slotMixes;
    std::vector<bool> slotEditorOpen;
    std::vector<TrackConfig> tracks;
    std::vector<FamilyState> families;
    SettingsState settings;
    TransportState transport;

    ArmHandler armHandler;
    TransportHandler transportHandler;
    ChangeHandler changeHandler;
    EditHandler editHandler;
    DetachHandler detachHandler;
    PatchHandler patchHandler;
    PatchSourceHandler patchSourceHandler;
    PatchEditorHandler patchEditorHandler;
    PatchEditorHandler patchEditorCloseHandler;
    PatchReloadHandler patchReloadHandler;
    PageRestartHandler pageRestartHandler;
    PluginPageProvider pluginPageProvider;
    PatchStateCaptureHandler patchStateCaptureHandler;
    FxChainProvider fxProvider;
    FxCommandHandler fxHandler;
    FxTunerProvider fxTunerProvider;
    FxMeterProvider fxMeterProvider;
    MasterFxChainProvider masterFxProvider;
    MasterFxCommandHandler masterFxHandler;
    MasterGainHandler masterGainHandler;
    MasterBalanceHandler masterBalanceHandler;
    MasterLimiterThresholdHandler masterLimiterThresholdHandler;
    TrackGainHandler trackGainHandler;
    MidiSourceValidator midiSourceValidator;
    TrackMidiInputHandler trackMidiInputHandler;
    TrackMidiActivityProvider trackMidiActivityProvider;
    TransportProvider transportProvider;
    ArrangementStateProvider arrangementProvider;
    ArrangementActiveHandler arrangementActiveHandler;
    ArrangementSnapshotProvider arrangementSnapshotProvider;
    ArrangementMutationHandler arrangementMutationHandler;
    RecordingProvider recordingProvider;
    RecordingActionHandler recordingStartHandler;
    RecordingActionHandler recordingStopHandler;
    RecordingAssetSummaryProvider recordingAssetSummaryProvider;
    RecordingAssetProvider recordingAssetProvider;
    RecordingSpoolProvider recordingSpoolProvider;
    RecordingSpoolReloadHandler recordingSpoolReloadHandler;
    RecordingSpoolTakeHandler recordingSpoolRecoverHandler;
    RecordingSpoolTakeHandler recordingSpoolDiscardHandler;
    SlotRuntimeProvider slotRuntimeProvider;
    ProjectStateProvider projectStateProvider;

    std::atomic<std::uint64_t> revision{0};
    std::shared_ptr<Lifetime> lifetime = std::make_shared<Lifetime>();

    const std::chrono::steady_clock::time_point startedAt;
};
}  // namespace Api
