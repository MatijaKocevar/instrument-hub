import type {
  ControlState,
  ControlTrack,
  ControlTrackHotFx,
  ControlTrackMidiInput,
} from "../../api/client";
import {
  clampTrackVolumeGain,
  trackDbForGain,
  trackVolumeStepForGain,
} from "../../features/grid";
import { ctx } from "../runtime/action-context";
import { failureToast } from "../utils/errors";

function trackAt(
  state: ControlState | null,
  index: number,
): ControlTrack | null {
  return state?.tracks?.find((track) => track.index === index) ?? null;
}

function withSelectedTrack(state: ControlState, index: number): ControlState {
  const track = trackAt(state, index);

  if (track === null) return state;

  return {
    ...state,
    armedSlot: track.slot,
    slots: state.slots.map((slot) => ({
      ...slot,
      armed: slot.index === track.slot,
    })),
    tracks: (state.tracks ?? []).map((candidate) => ({
      ...candidate,
      selected: candidate.index === index,
    })),
  };
}

function withToggledHotFx(
  state: ControlState,
  index: number,
  hot: number,
): ControlState {
  return {
    ...state,
    tracks: (state.tracks ?? []).map((track) =>
      track.index !== index
        ? track
        : {
            ...track,
            hotFx: track.hotFx.map((entry) =>
              entry.index === hot
                ? { ...entry, bypassed: !entry.bypassed }
                : entry,
            ),
          },
    ),
  };
}

function withTrackName(
  state: ControlState,
  index: number,
  name: string,
): ControlState {
  const track = trackAt(state, index);

  if (track === null) return state;

  return {
    ...state,
    slots: state.slots.map((slot) =>
      slot.index === track.slot ? { ...slot, name } : slot,
    ),
    tracks: (state.tracks ?? []).map((candidate) =>
      candidate.index === index ? { ...candidate, name } : candidate,
    ),
  };
}

function withTrackMidiInput(
  state: ControlState,
  index: number,
  midiInput: ControlTrackMidiInput,
): ControlState {
  return {
    ...state,
    tracks: (state.tracks ?? []).map((track) =>
      track.index === index ? { ...track, midiInput } : track,
    ),
  };
}

function withTrackGain(
  state: ControlState,
  index: number,
  gain: number,
): ControlState {
  const clamped = clampTrackVolumeGain(gain);

  return {
    ...state,
    tracks: (state.tracks ?? []).map((track) =>
      track.index !== index
        ? track
        : {
            ...track,
            volumeStep: trackVolumeStepForGain(clamped),
            volumeDb: trackDbForGain(clamped),
            gain: clamped,
          },
    ),
  };
}

function withHotFxAssignment(
  state: ControlState,
  index: number,
  hot: number,
  insertId: string,
  name: string,
  bypassed: boolean,
): ControlState {
  return {
    ...state,
    tracks: (state.tracks ?? []).map((track) => {
      if (track.index !== index) return track;

      const cleared = insertId.length
        ? track.hotFx.map((entry): ControlTrackHotFx =>
            entry.index !== hot && entry.id === insertId
              ? { ...entry, id: "", name: "", bypassed: false }
              : entry,
          )
        : track.hotFx;

      return {
        ...track,
        hotFx: cleared.map((entry) =>
          entry.index === hot
            ? { ...entry, id: insertId, name, bypassed }
            : entry,
        ),
      };
    }),
  };
}

interface PendingTrackChange {
  readonly id: number;
  readonly apply: (state: ControlState) => ControlState;
}

function applyPending(
  state: ControlState,
  pending: readonly PendingTrackChange[],
): ControlState {
  return pending.reduce((current, entry) => entry.apply(current), state);
}

let _sequence = 0;

let _pending: PendingTrackChange[] = [];

export async function selectTrack(index: number): Promise<boolean> {
  if (trackAt(ctx().getSnapshot().state, index) === null) return false;

  return run(
    "track:select",
    "Could not select track",
    (state) => withSelectedTrack(state, index),
    () => ctx().api.selectTrack(index),
  );
}

export async function renameTrack(
  index: number,
  name: string,
): Promise<boolean> {
  const next = name.trim();
  const track = trackAt(ctx().getSnapshot().state, index);

  if (track === null || next.length === 0 || next === track.name) return false;

  return run(
    "track:rename",
    "Could not rename track",
    (state) => withTrackName(state, index, next),
    () => ctx().api.renameTrack(index, next),
  );
}

export async function toggleTrackFx(
  index: number,
  hot: number,
): Promise<boolean> {
  const track = trackAt(ctx().getSnapshot().state, index);
  const assigned =
    track?.hotFx.some((entry) => entry.index === hot && entry.id.length > 0) ??
    false;

  if (!assigned) return false;

  return run(
    "track:toggle-fx",
    "Could not toggle Hot FX",
    (state) => withToggledHotFx(state, index, hot),
    () => ctx().api.toggleTrackFx(index, hot),
  );
}

export async function setTrackMidiInput(
  index: number,
  midiInput: ControlTrackMidiInput,
): Promise<boolean> {
  const track = trackAt(ctx().getSnapshot().state, index);

  if (track === null) return false;

  const current = track.midiInput;

  if (
    current.source === midiInput.source &&
    current.channel === midiInput.channel
  )
    return true;

  return run(
    "track:midi-input",
    "Could not update MIDI input route",
    (state) => withTrackMidiInput(state, index, midiInput),
    () => ctx().api.setTrackMidiInput(index, midiInput),
  );
}

export async function setTrackVolume(
  index: number,
  gain: number,
): Promise<boolean> {
  if (!Number.isFinite(gain)) return false;
  if (trackAt(ctx().getSnapshot().state, index) === null) return false;

  const clamped = clampTrackVolumeGain(gain);

  return run(
    "track:volume",
    "Could not set track volume",
    (state) => withTrackGain(state, index, clamped),
    () => ctx().api.setTrackVolume(index, clamped),
  );
}

export async function assignTrackHotFx(
  index: number,
  hot: number,
  insertId: string | null,
): Promise<boolean> {
  const track = trackAt(ctx().getSnapshot().state, index);

  if (track === null || hot < 0 || hot > 1) return false;

  const id = insertId ?? "";
  const chain =
    ctx().getSnapshot().fxSlot === track.slot
      ? ctx().getSnapshot().fxChain
      : null;
  const insert = chain?.inserts.find((candidate) => candidate.id === id);
  const name = insert?.name ?? "";

  return run(
    "track:assign-fx",
    "Could not assign Hot FX",
    (state) =>
      withHotFxAssignment(
        state,
        index,
        hot,
        id,
        name,
        insert?.bypassed ?? false,
      ),
    () => ctx().api.assignTrackFx(index, hot, id),
  );
}

export function preservePendingTrack(state: ControlState): ControlState {
  return applyPending(state, _pending);
}

async function run(
  key: string,
  title: string,
  apply: (state: ControlState) => ControlState,
  request: () => Promise<ControlState>,
): Promise<boolean> {
  const previous = ctx().getSnapshot().state;

  if (previous === null) return false;

  const pending: PendingTrackChange = {
    id: ++_sequence,
    apply,
  };

  _pending = [..._pending, pending];
  ctx().patch({ state: apply(previous) });

  try {
    const state = await request();

    removePending(pending);
    const current = ctx().getSnapshot().state;

    if (
      current === null ||
      state.revision >= current.revision ||
      state.uptimeMs < current.uptimeMs
    )
      ctx().patch({
        phase: "ready",
        state: applyPending(state, _pending),
        failedAttempts: 0,
        updatedAt: ctx().now(),
      });

    return true;
  } catch (error) {
    removePending(pending);
    await restore();
    ctx().notify(failureToast(title, error, key));
    return false;
  }
}

function removePending(pending: PendingTrackChange): void {
  _pending = _pending.filter((entry) => entry.id !== pending.id);
}

async function restore(): Promise<void> {
  try {
    const state = await ctx().api.getState();
    const current = ctx().getSnapshot().state;

    if (
      current === null ||
      state.revision >= current.revision ||
      state.uptimeMs < current.uptimeMs
    )
      ctx().patch({
        state: applyPending(state, _pending),
        phase: "ready",
        updatedAt: ctx().now(),
      });
  } catch {}
}
