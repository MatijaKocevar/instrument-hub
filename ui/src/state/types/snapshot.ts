import type {
  ControlArrangementSnapshot,
  ControlAudioMeasurement,
  ControlAudioState,
  ControlAudioWizard,
  ControlFxChain,
  ControlMidiState,
  ControlPairingState,
  ControlPluginList,
  ControlProjectOverview,
  ControlSpoolState,
  ControlState,
  ControlWaveformPeak,
} from "../../api/client";

export type ConnectionPhase = "idle" | "connecting" | "ready" | "offline";

export interface AppSnapshot {
  phase: ConnectionPhase;
  live: boolean;
  state: ControlState | null;
  arrangement: ControlArrangementSnapshot | null;
  arrangementLoading: boolean;
  arrangementError: string | null;
  arrangementPeaks: Readonly<Record<string, readonly ControlWaveformPeak[]>>;
  arrangementPeakErrors: Readonly<Record<string, string>>;
  spool: ControlSpoolState | null;
  spoolLoading: boolean;
  spoolError: string | null;
  spoolBusyTakeId: string | null;
  audio: ControlAudioState | null;
  error: string | null;
  audioError: string | null;
  measurement: ControlAudioMeasurement | null;
  audioWizard: ControlAudioWizard | null;
  audioWizardBusy: boolean;
  audioBusy: boolean;
  fxChain: ControlFxChain | null;
  fxSlot: number;
  fxCache: Readonly<Record<number, ControlFxChain>>;
  fxError: string | null;
  fxBusy: boolean;
  masterFxChain: ControlFxChain | null;
  masterFxError: string | null;
  masterFxBusy: boolean;
  sourceBusy: boolean;
  editorBusy: boolean;
  reloadBusy: boolean;
  reloadSlot: number;
  instrumentsBusy: boolean;
  captureBusy: boolean;
  plugins: ControlPluginList | null;
  pluginError: string | null;
  pluginBusy: boolean;
  midi: ControlMidiState | null;
  midiError: string | null;
  midiBusy: boolean;
  pairing: ControlPairingState | null;
  pairingBusy: boolean;
  project: ControlProjectOverview | null;
  projectBusy: boolean;
  unauthorized: boolean;
  failedAttempts: number;
  updatedAt: number | null;
}

export function initialSnapshot(): AppSnapshot {
  return {
    phase: "idle",
    live: false,
    state: null,
    arrangement: null,
    arrangementLoading: false,
    arrangementError: null,
    arrangementPeaks: {},
    arrangementPeakErrors: {},
    spool: null,
    spoolLoading: false,
    spoolError: null,
    spoolBusyTakeId: null,
    audio: null,
    error: null,
    audioError: null,
    measurement: null,
    audioWizard: null,
    audioWizardBusy: false,
    audioBusy: false,
    fxChain: null,
    fxSlot: -1,
    fxCache: {},
    fxError: null,
    fxBusy: false,
    masterFxChain: null,
    masterFxError: null,
    masterFxBusy: false,
    sourceBusy: false,
    editorBusy: false,
    reloadBusy: false,
    reloadSlot: -1,
    instrumentsBusy: false,
    captureBusy: false,
    plugins: null,
    pluginError: null,
    pluginBusy: false,
    midi: null,
    midiError: null,
    midiBusy: false,
    pairing: null,
    pairingBusy: false,
    project: null,
    projectBusy: false,
    unauthorized: false,
    failedAttempts: 0,
    updatedAt: null,
  };
}
