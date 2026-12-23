export interface LiveRecordingNote {
  readonly id: string;
  readonly startTick: number;
  readonly durationTicks: number;
  readonly pitch: number;
  readonly velocity: number;
  readonly channel: number;
}

export interface LiveRecordingTrack {
  readonly trackId: string;
  readonly clipStartTick: number;
  readonly clipLengthTicks: number;
  readonly liveLengthTicks: number;
  readonly loopLengthTicks: number;
  readonly notes: Readonly<Record<string, LiveRecordingNote>>;
  readonly noteIds: readonly string[];
}

export interface LiveRecordingState {
  readonly sequence: number;
  readonly active: boolean;
  readonly state: string;
  readonly recording: boolean;
  readonly countingIn: boolean;
  readonly finalizing: boolean;
  readonly loopEnabled: boolean;
  readonly startTick: number;
  readonly currentTick: number;
  readonly lengthTicks: number;
  readonly loopStartTick: number;
  readonly loopEndTick: number;
  readonly tracks: Readonly<Record<string, LiveRecordingTrack>>;
}

export interface LiveTrackDelta {
  readonly trackId: string;
  readonly clipStartTick: number;
  readonly clipLengthTicks: number;
  readonly liveLengthTicks: number;
  readonly loopLengthTicks: number;
  readonly upsertNotes: readonly LiveRecordingNote[];
  readonly removeNoteIds: readonly string[];
}

export interface LiveRecordingSnapshotFrame extends LiveRecordingState {
  readonly kind: "snapshot";
}

export interface LiveRecordingDeltaFrame {
  readonly kind: "delta";
  readonly sequence: number;
  readonly active: boolean;
  readonly state: string;
  readonly recording: boolean;
  readonly countingIn: boolean;
  readonly finalizing: boolean;
  readonly loopEnabled: boolean;
  readonly startTick: number;
  readonly currentTick: number;
  readonly lengthTicks: number;
  readonly loopStartTick: number;
  readonly loopEndTick: number;
  readonly tracks: readonly LiveTrackDelta[];
  readonly removedTrackIds: readonly string[];
}

export type LiveRecordingFrame =
  LiveRecordingSnapshotFrame | LiveRecordingDeltaFrame;

export const EMPTY_LIVE_RECORDING: LiveRecordingState = {
  sequence: 0,
  active: false,
  state: "idle",
  recording: false,
  countingIn: false,
  finalizing: false,
  loopEnabled: false,
  startTick: 0,
  currentTick: 0,
  lengthTicks: 0,
  loopStartTick: 0,
  loopEndTick: 0,
  tracks: {},
};
