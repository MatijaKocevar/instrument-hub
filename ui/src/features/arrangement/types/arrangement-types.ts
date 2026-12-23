import type { ReactNode } from "react";
import type { EffectDragPayload } from "../../grid";
import type {
  ArrangementClipCreateInput,
  ArrangementClipDuplicateInput,
  ArrangementClipPatch,
  ArrangementTrackPatch,
} from "../../../api/arrangement";
import type {
  ControlArrangementClip,
  ControlArrangementMidiNote,
  ControlArrangementSnapshot,
  ControlMidiState,
  ControlSpoolState,
  ControlState,
  ControlTrack,
  ControlTransportPatch,
  ControlWaveformPeak,
} from "../../../api/client";
import type { ConnectionPhase } from "../../../state/types/snapshot";
import type { ProjectStatus } from "../../../state/utils/project-status";

export type TrackRecordMode = "midi" | "audio";

export interface ArrangementLaneTrack {
  readonly index: number;
  readonly id: string;
  readonly name: string;
  readonly slot: number;
  readonly colour: string;
  readonly instrumentName: string;
  readonly empty: boolean;
  readonly selected: boolean;
  readonly gain: number;
  readonly volumeDb: number;
  readonly pan: number;
  readonly mute: boolean;
  readonly solo: boolean;
  readonly audible: boolean;
  readonly armed: boolean;
  readonly monitored: boolean;
  readonly recordMode: TrackRecordMode;
  readonly overdub: boolean;
  readonly midiInput: NonNullable<ControlTrack["midiInput"]>;
  readonly midiActivity: NonNullable<ControlTrack["midiActivity"]>;
  readonly engineReady: boolean;
  readonly engineWarming: boolean;
  readonly engineError: string;
}

export interface ArrangementPageProps {
  readonly state: ControlState | null;
  readonly connectionPhase: ConnectionPhase;
  readonly live: boolean;
  readonly project: ProjectStatus;
  readonly midi: ControlMidiState | null;
  readonly midiError: string | null;
  readonly midiBusy: boolean;
  readonly arrangement: ControlArrangementSnapshot | null;
  readonly arrangementLoading: boolean;
  readonly arrangementError: string | null;
  readonly arrangementPeaks: Readonly<
    Record<string, readonly ControlWaveformPeak[]>
  >;
  readonly arrangementPeakErrors?: Readonly<Record<string, string>>;
  readonly spool: ControlSpoolState | null;
  readonly spoolLoading: boolean;
  readonly spoolError: string | null;
  readonly spoolBusyTakeId: string | null;
  readonly onRecoverTake: (takeId: string) => Promise<boolean>;
  readonly onDiscardTake: (takeId: string) => Promise<boolean>;
  readonly onReloadSpool: () => void;
  readonly onRetry: () => void;
  readonly onReloadMidi: () => void;
  readonly onSetMidiInput: (
    index: number,
    midiInput: NonNullable<ControlTrack["midiInput"]>,
  ) => Promise<boolean>;
  readonly onSelectTrack?: (index: number) => void;
  readonly onDropEffect?: (slot: number, payload: EffectDragPayload) => void;
  readonly renderInstrumentPanel?: (extraControls: ReactNode) => ReactNode;
  readonly onRenameTrack: (index: number, name: string) => void;
  readonly onSetTrackMute: (slot: number, muted: boolean) => void;
  readonly onSetTrackSolo: (slot: number, solo: boolean) => void;
  readonly onSetTrackVolume?: (index: number, gain: number) => void;
  readonly onPanChange?: (slot: number, pan: number) => void;
  readonly onLoadPeaks: (assetId: string, force?: boolean) => void;
  readonly onUpdateTransport: (
    patch: ControlTransportPatch,
  ) => Promise<boolean>;
  readonly onPatchTrack: (
    trackId: string,
    patch: ArrangementTrackPatch,
  ) => Promise<boolean>;
  readonly onSetSnapTicks: (snapTicks: number) => Promise<boolean>;
  readonly onUndo: () => Promise<boolean>;
  readonly onRedo: () => Promise<boolean>;
  readonly onStartRecording: () => Promise<boolean>;
  readonly onStopRecording: () => Promise<boolean>;
  readonly onMoveClip: (
    clipId: string,
    move: { startTick?: number; trackId?: string },
  ) => Promise<boolean>;
  readonly onUpdateClip: (
    clipId: string,
    patch: ArrangementClipPatch,
  ) => Promise<boolean>;
  readonly onDeleteClips: (clipIds: readonly string[]) => Promise<boolean>;
  readonly onSplitClip: (clipId: string, splitTick: number) => Promise<boolean>;
  readonly onDuplicateClip: (
    clipId: string,
    duplicate: ArrangementClipDuplicateInput,
  ) => Promise<boolean>;
  readonly onCreateClip: (clip: ArrangementClipCreateInput) => Promise<boolean>;
  readonly onReplaceNotes: (
    clipId: string,
    notes: readonly ControlArrangementMidiNote[],
  ) => Promise<boolean>;
  readonly onQuantizeNotes: (
    clipId: string,
    gridTicks: number,
    quantizeDurations: boolean,
  ) => Promise<boolean>;
}

export type ArrangementClipView = ControlArrangementClip;

export interface TrackClipMap {
  readonly byTrack: ReadonlyMap<string, readonly ArrangementClipView[]>;
  readonly total: number;
  readonly maxEndTick: number;
}

export interface ArrangementEngineSummary {
  readonly active: boolean;
  readonly ready: boolean;
  readonly state: string;
  readonly error: string;
  readonly readyCount: number;
  readonly warmingCount: number;
  readonly errorCount: number;
  readonly totalCount: number;
}
