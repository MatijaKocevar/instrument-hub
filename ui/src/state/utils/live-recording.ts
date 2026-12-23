import {
  EMPTY_LIVE_RECORDING,
  type LiveRecordingDeltaFrame,
  type LiveRecordingFrame,
  type LiveRecordingNote,
  type LiveRecordingSnapshotFrame,
  type LiveRecordingState,
  type LiveRecordingTrack,
  type LiveTrackDelta,
} from "../types/live-recording";

type UnknownRecord = Record<string, unknown>;

function asRecord(value: unknown): UnknownRecord | null {
  return value !== null && typeof value === "object"
    ? (value as UnknownRecord)
    : null;
}

function finiteNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function booleanValue(value: unknown): boolean {
  return value === true;
}

function stringValue(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function parseNote(value: unknown): LiveRecordingNote | null {
  const record = asRecord(value);

  if (record === null) return null;

  const id = stringValue(record.id);
  const startTick = finiteNumber(record.startTick);
  const durationTicks = finiteNumber(record.durationTicks);
  const pitch = finiteNumber(record.pitch);
  const velocity = finiteNumber(record.velocity);
  const channel = finiteNumber(record.channel);

  if (
    id.length === 0 ||
    startTick === null ||
    durationTicks === null ||
    pitch === null ||
    velocity === null ||
    channel === null
  )
    return null;

  return { id, startTick, durationTicks, pitch, velocity, channel };
}

function parseNotes(value: unknown): LiveRecordingNote[] {
  if (!Array.isArray(value)) return [];

  const notes: LiveRecordingNote[] = [];

  for (const item of value) {
    const note = parseNote(item);

    if (note !== null) notes.push(note);
  }

  return notes;
}

function parseStrings(value: unknown): string[] {
  if (!Array.isArray(value)) return [];

  return value.filter((item): item is string => typeof item === "string");
}

function parseSnapshotTrack(value: unknown): LiveRecordingTrack | null {
  const record = asRecord(value);

  if (record === null) return null;

  const trackId = stringValue(record.trackId);
  const clipStartTick = finiteNumber(record.clipStartTick);
  const clipLengthTicks = finiteNumber(record.clipLengthTicks);
  const liveLengthTicks = finiteNumber(record.liveLengthTicks);
  const loopLengthTicks = finiteNumber(record.loopLengthTicks);

  if (
    trackId.length === 0 ||
    clipStartTick === null ||
    clipLengthTicks === null ||
    liveLengthTicks === null ||
    loopLengthTicks === null
  )
    return null;

  const notes: Record<string, LiveRecordingNote> = {};
  const noteIds: string[] = [];

  for (const note of parseNotes(record.notes)) {
    if (notes[note.id] !== undefined) continue;

    notes[note.id] = note;
    noteIds.push(note.id);
  }

  return {
    trackId,
    clipStartTick,
    clipLengthTicks,
    liveLengthTicks,
    loopLengthTicks,
    notes,
    noteIds,
  };
}

function parseTrackDelta(value: unknown): LiveTrackDelta | null {
  const record = asRecord(value);

  if (record === null) return null;

  const trackId = stringValue(record.trackId);
  const clipStartTick = finiteNumber(record.clipStartTick);
  const clipLengthTicks = finiteNumber(record.clipLengthTicks);
  const liveLengthTicks = finiteNumber(record.liveLengthTicks);
  const loopLengthTicks = finiteNumber(record.loopLengthTicks);

  if (
    trackId.length === 0 ||
    clipStartTick === null ||
    clipLengthTicks === null ||
    liveLengthTicks === null ||
    loopLengthTicks === null
  )
    return null;

  return {
    trackId,
    clipStartTick,
    clipLengthTicks,
    liveLengthTicks,
    loopLengthTicks,
    upsertNotes: parseNotes(record.upsertNotes),
    removeNoteIds: parseStrings(record.removeNoteIds),
  };
}

function parseCommon(value: UnknownRecord) {
  return {
    sequence: finiteNumber(value.seq) ?? 0,
    active: booleanValue(value.active),
    state: stringValue(value.state),
    recording: booleanValue(value.recording),
    countingIn: booleanValue(value.countingIn),
    finalizing: booleanValue(value.finalizing),
    loopEnabled: booleanValue(value.loopEnabled),
    startTick: finiteNumber(value.startTick) ?? 0,
    currentTick: finiteNumber(value.currentTick) ?? 0,
    lengthTicks: finiteNumber(value.lengthTicks) ?? 0,
    loopStartTick: finiteNumber(value.loopStartTick) ?? 0,
    loopEndTick: finiteNumber(value.loopEndTick) ?? 0,
  };
}

export function parseLiveRecordingFrame(
  data: unknown,
): LiveRecordingFrame | null {
  let parsed: unknown = data;

  if (typeof data === "string") {
    try {
      parsed = JSON.parse(data) as unknown;
    } catch {
      return null;
    }
  }

  const record = asRecord(parsed);

  if (record === null || record.type !== "recording-live") return null;

  const common = parseCommon(record);
  const kind = record.kind;

  if (kind === "snapshot") {
    const tracks: Record<string, LiveRecordingTrack> = {};

    if (Array.isArray(record.tracks)) {
      for (const item of record.tracks) {
        const track = parseSnapshotTrack(item);

        if (track !== null) tracks[track.trackId] = track;
      }
    }

    const frame: LiveRecordingSnapshotFrame = {
      kind: "snapshot",
      ...common,
      tracks,
    };

    return frame;
  }

  if (kind === "delta") {
    const tracks: LiveTrackDelta[] = [];

    if (Array.isArray(record.tracks)) {
      for (const item of record.tracks) {
        const track = parseTrackDelta(item);

        if (track !== null) tracks.push(track);
      }
    }

    const frame: LiveRecordingDeltaFrame = {
      kind: "delta",
      ...common,
      tracks,
      removedTrackIds: parseStrings(record.removedTrackIds),
    };

    return frame;
  }

  return null;
}

function applyDeltaTrack(
  previous: LiveRecordingTrack | undefined,
  delta: LiveTrackDelta,
): LiveRecordingTrack {
  const notes: Record<string, LiveRecordingNote> = previous?.notes
    ? { ...previous.notes }
    : {};
  let noteIds: string[] = previous?.noteIds ? [...previous.noteIds] : [];

  for (const id of delta.removeNoteIds) {
    delete notes[id];
  }

  if (delta.removeNoteIds.length > 0) {
    const removed = new Set(delta.removeNoteIds);
    noteIds = noteIds.filter((id) => !removed.has(id));
  }

  for (const note of delta.upsertNotes) {
    if (notes[note.id] === undefined) noteIds.push(note.id);
    notes[note.id] = note;
  }

  return {
    trackId: delta.trackId,
    clipStartTick: delta.clipStartTick,
    clipLengthTicks: delta.clipLengthTicks,
    liveLengthTicks: delta.liveLengthTicks,
    loopLengthTicks: delta.loopLengthTicks,
    notes,
    noteIds,
  };
}

export function applyLiveRecordingFrame(
  current: LiveRecordingState,
  frame: LiveRecordingFrame,
): LiveRecordingState {
  if (frame.kind === "snapshot") {
    return {
      sequence: frame.sequence,
      active: frame.active,
      state: frame.state,
      recording: frame.recording,
      countingIn: frame.countingIn,
      finalizing: frame.finalizing,
      loopEnabled: frame.loopEnabled,
      startTick: frame.startTick,
      currentTick: frame.currentTick,
      lengthTicks: frame.lengthTicks,
      loopStartTick: frame.loopStartTick,
      loopEndTick: frame.loopEndTick,
      tracks: frame.tracks,
    };
  }

  if (frame.sequence <= current.sequence) return current;

  const tracks: Record<string, LiveRecordingTrack> = { ...current.tracks };

  for (const id of frame.removedTrackIds) delete tracks[id];

  for (const delta of frame.tracks)
    tracks[delta.trackId] = applyDeltaTrack(tracks[delta.trackId], delta);

  return {
    sequence: frame.sequence,
    active: frame.active,
    state: frame.state,
    recording: frame.recording,
    countingIn: frame.countingIn,
    finalizing: frame.finalizing,
    loopEnabled: frame.loopEnabled,
    startTick: frame.startTick,
    currentTick: frame.currentTick,
    lengthTicks: frame.lengthTicks,
    loopStartTick: frame.loopStartTick,
    loopEndTick: frame.loopEndTick,
    tracks,
  };
}

export function applyLiveRecordingFrames(
  current: LiveRecordingState,
  frames: readonly LiveRecordingFrame[],
): LiveRecordingState {
  let next = current;

  for (const frame of frames) next = applyLiveRecordingFrame(next, frame);

  return next;
}

export function resetLiveRecordingState(): LiveRecordingState {
  return EMPTY_LIVE_RECORDING;
}
