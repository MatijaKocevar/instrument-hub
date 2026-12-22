import type {
  ControlApi,
  ControlAudioPatch,
  ControlFxInsertRequest,
  ControlFxInsertUpdate,
  ControlFxTunerState,
  ControlMidiInputUpdate,
  ControlPatchSourceRequest,
  ControlPatchUpdate,
  ControlArrangementMidiNote,
  ControlState,
  ControlTrackMidiInput,
  ControlTransportPatch,
} from "../api/client";
import type {
  ArrangementClipCreateInput,
  ArrangementClipDuplicateInput,
  ArrangementClipMoveInput,
  ArrangementClipPatch,
  ArrangementTrackPatch,
} from "../api/arrangement";
import type { ActionContext } from "./actionContext";
import { ArrangementActions } from "./arrangement";
import { ArrangementEditActions } from "./arrangementEdit";
import { AudioActions } from "./audio";
import { FxActions } from "./fx";
import { MidiActions } from "./midi";
import { MasterFxActions } from "./masterFx";
import { MasterVolumeActions } from "./masterVolume";
import {
  resolveAppStoreOptions,
  type AppStoreOptions,
  type ResolvedAppStoreOptions,
} from "./options";
import { PairingActions } from "./pairing";
import { PatchArmActions } from "./patchArm";
import { PatchCaptureActions } from "./patchCapture";
import { PatchEditorActions } from "./patchEditor";
import { PatchReloadActions } from "./patchReload";
import { PatchSourceActions } from "./patchSource";
import { PatchUpdateActions } from "./patchUpdate";
import { PluginActions } from "./plugins";
import { PollLoop } from "./pollLoop";
import { ProjectActions } from "./project";
import { RecordingActions } from "./recording";
import { RecoveryActions } from "./recovery";
import { refreshSnapshot } from "./refresh";
import type { AppSnapshot } from "./snapshot";
import { StateSync } from "./stateSync";
import { StoreCore } from "./storeCore";
import { ToastCenter } from "./toastCenter";
import type { Toast, ToastInput } from "./toastTypes";
import { TrackActions } from "./track";
import { TransportActions } from "./transport";

export type { AppStoreOptions } from "./options";
export type { AppSnapshot, ConnectionPhase } from "./snapshot";
export type { Toast, ToastInput, ToastSeverity } from "./toastTypes";

export class AppStore {
  private readonly api: ControlApi;
  private readonly options: ResolvedAppStoreOptions;
  private readonly core: StoreCore;
  private readonly toasts = new ToastCenter();
  private readonly polling: PollLoop;
  private readonly sync: StateSync;
  private readonly patchArm: PatchArmActions;
  private readonly patchUpdate: PatchUpdateActions;
  private readonly patchSource: PatchSourceActions;
  private readonly patchEditor: PatchEditorActions;
  private readonly patchReload: PatchReloadActions;
  private readonly patchCapture: PatchCaptureActions;
  private readonly arrangement: ArrangementActions;
  private readonly arrangementEdit: ArrangementEditActions;
  private readonly recording: RecordingActions;
  private readonly recovery: RecoveryActions;
  private readonly fx: FxActions;
  private readonly masterVolume: MasterVolumeActions;
  private readonly masterFx: MasterFxActions;
  private readonly plugins: PluginActions;
  private readonly midi: MidiActions;
  private readonly audio: AudioActions;
  private readonly transport: TransportActions;
  private readonly pairing: PairingActions;
  private readonly project: ProjectActions;
  private readonly track: TrackActions;

  constructor(api: ControlApi, options: AppStoreOptions = {}) {
    this.api = api;
    this.options = resolveAppStoreOptions(options);
    this.core = new StoreCore();

    const context: ActionContext = {
      api,
      now: this.options.now,
      getSnapshot: this.core.getSnapshot,
      patch: this.core.patch,
      notify: this.toasts.notify,
    };

    this.patchArm = new PatchArmActions(context);
    this.patchUpdate = new PatchUpdateActions(context);
    this.fx = new FxActions(context);
    this.patchSource = new PatchSourceActions(context, (slot) =>
      this.fx.loadFxChain(slot, { force: true }),
    );
    this.patchEditor = new PatchEditorActions(context);
    this.patchReload = new PatchReloadActions(context);
    this.patchCapture = new PatchCaptureActions(context);
    this.arrangement = new ArrangementActions(context);
    this.arrangementEdit = new ArrangementEditActions(context);
    this.recording = new RecordingActions(context);
    this.recovery = new RecoveryActions(context);
    this.masterVolume = new MasterVolumeActions(context);
    this.masterFx = new MasterFxActions(context);
    this.plugins = new PluginActions(context);
    this.midi = new MidiActions(context);
    this.audio = new AudioActions(context);
    this.transport = new TransportActions(context, (slot, report) =>
      this.patchArm.armSlot(slot, report ?? true),
    );
    this.pairing = new PairingActions(context, {
      storage: this.options.storage,
      refresh: () => this.refresh(),
    });
    this.project = new ProjectActions(context);
    this.track = new TrackActions(context);

    this.polling = new PollLoop(
      this.options,
      () => this.load(),
      () => this.core.getSnapshot().failedAttempts,
    );

    this.sync = new StateSync({
      baseUrl: api.baseUrl,
      socketFactory: this.options.stateSocketFactory,
      reconnectBaseMs: this.options.retryBaseMs,
      reconnectMaxMs: this.options.retryMaxMs,
      currentState: () => this.core.getSnapshot().state,
      applyState: (state) => {
        this.core.patch({
          phase: "ready",
          state: this.withPendingState(state),
          error: null,
          unauthorized: false,
          failedAttempts: 0,
          updatedAt: this.options.now(),
        });
      },
      onLiveChange: (live) => {
        if (this.core.getSnapshot().live !== live) this.core.patch({ live });
      },
      onAuxiliaryChange: () => {
        void this.refresh();
      },
    });
  }

  getSnapshot = (): AppSnapshot => this.core.getSnapshot();

  get baseUrl(): string {
    return this.api.baseUrl;
  }

  get token(): string | null {
    return this.api.token;
  }

  subscribe = (listener: () => void): (() => void) =>
    this.core.subscribe(listener);

  getToasts = (): readonly Toast[] => this.toasts.getSnapshot();

  subscribeToasts = (listener: () => void): (() => void) =>
    this.toasts.subscribe(listener);

  notify = (input: ToastInput): void => {
    this.toasts.notify(input);
  };

  dismissToast = (id: number): void => {
    this.toasts.dismiss(id);
  };

  dismissToastKey = (key: string): void => {
    this.toasts.dismissKey(key);
  };

  resolveToast = (key: string, input: ToastInput): void => {
    this.toasts.resolve(key, input);
  };

  clearToasts = (): void => {
    this.toasts.clear();
  };

  refresh = (): Promise<boolean> => this.polling.refresh();

  start(): void {
    this.polling.start();
    this.sync.start();
  }

  stop(): void {
    this.sync.stop();
    this.polling.stop();
  }

  retryDelayMs(): number {
    return this.polling.retryDelayMs();
  }

  armSlot = (slot: number | null): Promise<boolean> =>
    this.patchArm.armSlot(slot);

  selectTrack = (index: number): Promise<boolean> =>
    this.track.selectTrack(index);

  renameTrack = (index: number, name: string): Promise<boolean> =>
    this.track.renameTrack(index, name);

  toggleTrackFx = (index: number, hot: number): Promise<boolean> =>
    this.track.toggleTrackFx(index, hot);

  setTrackVolume = (index: number, gain: number): Promise<boolean> =>
    this.track.setTrackVolume(index, gain);

  setTrackMidiInput = (
    index: number,
    midiInput: ControlTrackMidiInput,
  ): Promise<boolean> => this.track.setTrackMidiInput(index, midiInput);

  loadArrangement = (): Promise<boolean> => this.arrangement.loadArrangement();

  enterArrangement = (): Promise<boolean> =>
    this.arrangement.enterArrangement();

  leaveArrangementIfSafe = (): Promise<boolean> =>
    this.arrangement.leaveArrangementIfSafe();

  loadArrangementPeaks = (assetId: string, force = false): Promise<void> =>
    this.arrangement.loadArrangementPeaks(assetId, force);

  setArrangementSnapTicks = (snapTicks: number): Promise<boolean> =>
    this.arrangement.setSnapTicks(snapTicks);

  patchArrangementTrack = (
    trackId: string,
    patch: ArrangementTrackPatch,
  ): Promise<boolean> => this.arrangement.patchTrack(trackId, patch);

  undoArrangement = (): Promise<boolean> => this.arrangementEdit.undo();

  redoArrangement = (): Promise<boolean> => this.arrangementEdit.redo();

  moveArrangementClip = (
    clipId: string,
    move: ArrangementClipMoveInput,
  ): Promise<boolean> => this.arrangementEdit.moveClip(clipId, move);

  updateArrangementClip = (
    clipId: string,
    patch: ArrangementClipPatch,
  ): Promise<boolean> => this.arrangementEdit.updateClip(clipId, patch);

  deleteArrangementClip = (clipId: string): Promise<boolean> =>
    this.arrangementEdit.deleteClip(clipId);

  splitArrangementClip = (
    clipId: string,
    splitTick: number,
  ): Promise<boolean> => this.arrangementEdit.splitClip(clipId, splitTick);

  duplicateArrangementClip = (
    clipId: string,
    duplicate: ArrangementClipDuplicateInput,
  ): Promise<boolean> => this.arrangementEdit.duplicateClip(clipId, duplicate);

  createArrangementClip = (
    clip: ArrangementClipCreateInput,
  ): Promise<boolean> => this.arrangementEdit.createClip(clip);

  replaceArrangementClipNotes = (
    clipId: string,
    notes: readonly ControlArrangementMidiNote[],
  ): Promise<boolean> => this.arrangementEdit.replaceNotes(clipId, notes);

  quantizeArrangementClipNotes = (
    clipId: string,
    gridTicks: number,
    quantizeDurations: boolean,
  ): Promise<boolean> =>
    this.arrangementEdit.quantizeNotes(clipId, gridTicks, quantizeDurations);

  loadRecordingSpool = (): Promise<boolean> => this.recovery.loadSpool();

  recoverRecordingTake = (takeId: string): Promise<boolean> =>
    this.recovery.recoverTake(takeId);

  discardRecordingTake = (takeId: string): Promise<boolean> =>
    this.recovery.discardTake(takeId);

  startRecording = (): Promise<boolean> => this.recording.start();

  stopRecording = async (): Promise<boolean> => {
    const stopped = await this.recording.stop();

    if (stopped) await this.arrangement.loadArrangement();

    return stopped;
  };

  assignTrackHotFx = (
    index: number,
    hot: number,
    insertId: string | null,
  ): Promise<boolean> => this.track.assignTrackHotFx(index, hot, insertId);

  setMasterGain = (gain: number): Promise<boolean> =>
    this.masterVolume.setMasterGain(gain);

  setMasterBalance = (balance: number): Promise<boolean> =>
    this.masterVolume.setMasterBalance(balance);

  loadMasterFxChain = (options: { force?: boolean } = {}): Promise<boolean> =>
    this.masterFx.loadMasterFxChain(options);

  addMasterFxInsert = (insert: ControlFxInsertRequest): Promise<boolean> =>
    this.masterFx.addMasterFxInsert(insert);

  updateMasterFxInsert = (
    index: number,
    update: ControlFxInsertUpdate,
  ): Promise<boolean> => this.masterFx.updateMasterFxInsert(index, update);

  setMasterFxBypass = (index: number, bypassed: boolean): Promise<boolean> =>
    this.masterFx.updateMasterFxInsert(index, { bypassed });

  removeMasterFxInsert = (index: number): Promise<boolean> =>
    this.masterFx.removeMasterFxInsert(index);

  moveMasterFxInsert = (from: number, to: number): Promise<boolean> =>
    this.masterFx.moveMasterFxInsert(from, to);

  replaceMasterFxChain = (
    inserts: readonly ControlFxInsertRequest[],
  ): Promise<boolean> => this.masterFx.replaceMasterFxChain(inserts);

  clearMasterFxChain = (): Promise<boolean> =>
    this.masterFx.clearMasterFxChain();

  updatePatch = (slot: number, patch: ControlPatchUpdate): Promise<boolean> =>
    this.patchUpdate.updatePatch(slot, patch);

  changeInstrumentSource = (
    slot: number,
    source: ControlPatchSourceRequest,
  ): Promise<boolean> => this.patchSource.changeInstrumentSource(slot, source);

  openInstrumentEditor = (slot: number): Promise<boolean> =>
    this.patchEditor.openInstrumentEditor(slot);

  closeInstrumentEditor = (slot: number): Promise<boolean> =>
    this.patchEditor.closeInstrumentEditor(slot);

  reloadInstrumentPlugin = (slot: number): Promise<boolean> =>
    this.patchReload.reloadInstrumentPlugin(slot);

  savePatchSound = (slot: number): Promise<boolean> =>
    this.patchCapture.savePatchSound(slot);

  loadProject = (): Promise<boolean> => this.project.loadProject();

  newProject = (path?: string, name?: string): Promise<boolean> =>
    this.project.newProject(path, name);

  openProject = (path: string): Promise<boolean> =>
    this.project.openProject(path);

  openProjectDialog = (): Promise<boolean> => this.project.openProjectDialog();

  saveProject = (): Promise<boolean> => this.project.saveProject();

  saveProjectAs = (path: string): Promise<boolean> =>
    this.project.saveProjectAs(path);

  saveProjectAsDialog = (): Promise<boolean> =>
    this.project.saveProjectAsDialog();

  closeProject = (): Promise<boolean> => this.project.closeProject();

  loadFxChain = (
    slot: number,
    options: { force?: boolean } = {},
  ): Promise<boolean> => this.fx.loadFxChain(slot, options);

  getTuner = (slot: number, index: number): Promise<ControlFxTunerState> =>
    this.fx.getTuner(slot, index);

  addFxInsert = (
    slot: number,
    insert: ControlFxInsertRequest,
  ): Promise<boolean> => this.fx.addFxInsert(slot, insert);

  updateFxInsert = (
    slot: number,
    index: number,
    update: ControlFxInsertUpdate,
  ): Promise<boolean> => this.fx.updateFxInsert(slot, index, update);

  removeFxInsert = (slot: number, index: number): Promise<boolean> =>
    this.fx.removeFxInsert(slot, index);

  moveFxInsert = (slot: number, from: number, to: number): Promise<boolean> =>
    this.fx.moveFxInsert(slot, from, to);

  replaceFxChain = (
    slot: number,
    inserts: readonly ControlFxInsertRequest[],
  ): Promise<boolean> => this.fx.replaceFxChain(slot, inserts);

  loadPlugins = (search?: string): Promise<boolean> =>
    this.plugins.loadPlugins(search);

  rescanPlugins = (): Promise<boolean> => this.plugins.rescanPlugins();

  loadMidi = (): Promise<boolean> => this.midi.loadMidi();

  refreshMidi = (): Promise<boolean> => this.midi.refreshMidi();

  updateMidiInput = (patch: ControlMidiInputUpdate): Promise<boolean> =>
    this.midi.updateMidiInput(patch);

  toggleMidiInput = (id: string, enabled: boolean): Promise<boolean> =>
    this.midi.toggleMidiInput(id, enabled);

  measureMidiLatency = (id: string): Promise<boolean> =>
    this.midi.measureMidiLatency(id);

  updateTransport = (patch: ControlTransportPatch): Promise<boolean> =>
    this.transport.updateTransport(patch);

  panic = (): Promise<boolean> => this.transport.panic();

  updateAudio = (patch: ControlAudioPatch): Promise<boolean> =>
    this.audio.updateAudio(patch);

  measureLatency = (
    source: "loopback" | "device" = "loopback",
  ): Promise<boolean> => this.audio.measureLatency(source);

  recommendAudioSetup = (): Promise<boolean> =>
    this.audio.recommendAudioSetup();

  applyAudioSetup = (): Promise<boolean> => this.audio.applyAudioSetup();

  dismissAudioWizard = (): void => this.audio.dismissAudioWizard();

  toggleLan = (enabled: boolean): Promise<boolean> =>
    this.pairing.toggleLan(enabled);

  pair = (code: string): Promise<boolean> => this.pairing.pair(code);

  forgetPairing = (): Promise<boolean> => this.pairing.forgetPairing();

  private load(): Promise<boolean> {
    return refreshSnapshot({
      api: this.api,
      now: this.options.now,
      getSnapshot: this.core.getSnapshot,
      patch: this.core.patch,
      notify: this.toasts.notify,
      resolveToast: this.toasts.resolve,
      preservePending: (state) => this.withPendingState(state),
    });
  }

  private withPendingState(state: ControlState): ControlState {
    let merged = this.patchArm.preservePending(state);

    merged = this.masterVolume.preservePending(merged);
    merged = this.track.preservePending(merged);
    merged = this.patchUpdate.preservePending(merged);

    return this.transport.preservePending(merged);
  }
}
