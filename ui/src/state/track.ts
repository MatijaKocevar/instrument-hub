import type {
  ControlState,
  ControlTrack,
  ControlTrackHotFx,
  ControlTrackMidiInput,
} from "../api/client";
import {
  clampTrackVolumeGain,
  trackDbForGain,
  trackVolumeStepForGain,
} from "../features/grid";
import type { ActionContext } from "./action-context";
import { failureToast } from "./errors";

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

export class TrackActions {
  private sequence = 0;
  private pending: PendingTrackChange[] = [];

  constructor(private readonly context: ActionContext) {}

  selectTrack = async (index: number): Promise<boolean> => {
    if (trackAt(this.snapshot.state, index) === null) return false;

    return this.run(
      "track:select",
      "Could not select track",
      (state) => withSelectedTrack(state, index),
      () => this.context.api.selectTrack(index),
    );
  };

  renameTrack = async (index: number, name: string): Promise<boolean> => {
    const next = name.trim();
    const track = trackAt(this.snapshot.state, index);

    if (track === null || next.length === 0 || next === track.name)
      return false;

    return this.run(
      "track:rename",
      "Could not rename track",
      (state) => withTrackName(state, index, next),
      () => this.context.api.renameTrack(index, next),
    );
  };

  toggleTrackFx = async (index: number, hot: number): Promise<boolean> => {
    const track = trackAt(this.snapshot.state, index);
    const assigned =
      track?.hotFx.some(
        (entry) => entry.index === hot && entry.id.length > 0,
      ) ?? false;

    if (!assigned) return false;

    return this.run(
      "track:toggle-fx",
      "Could not toggle Hot FX",
      (state) => withToggledHotFx(state, index, hot),
      () => this.context.api.toggleTrackFx(index, hot),
    );
  };

  setTrackMidiInput = async (
    index: number,
    midiInput: ControlTrackMidiInput,
  ): Promise<boolean> => {
    const track = trackAt(this.snapshot.state, index);

    if (track === null) return false;

    const current = track.midiInput;

    if (
      current.source === midiInput.source &&
      current.channel === midiInput.channel
    )
      return true;

    return this.run(
      "track:midi-input",
      "Could not update MIDI input route",
      (state) => withTrackMidiInput(state, index, midiInput),
      () => this.context.api.setTrackMidiInput(index, midiInput),
    );
  };

  setTrackVolume = async (index: number, gain: number): Promise<boolean> => {
    if (!Number.isFinite(gain)) return false;
    if (trackAt(this.snapshot.state, index) === null) return false;

    const clamped = clampTrackVolumeGain(gain);

    return this.run(
      "track:volume",
      "Could not set track volume",
      (state) => withTrackGain(state, index, clamped),
      () => this.context.api.setTrackVolume(index, clamped),
    );
  };

  assignTrackHotFx = async (
    index: number,
    hot: number,
    insertId: string | null,
  ): Promise<boolean> => {
    const track = trackAt(this.snapshot.state, index);

    if (track === null || hot < 0 || hot > 1) return false;

    const id = insertId ?? "";
    const chain =
      this.snapshot.fxSlot === track.slot ? this.snapshot.fxChain : null;
    const insert = chain?.inserts.find((candidate) => candidate.id === id);
    const name = insert?.name ?? "";

    return this.run(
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
      () => this.context.api.assignTrackFx(index, hot, id),
    );
  };

  preservePending = (state: ControlState): ControlState =>
    applyPending(state, this.pending);

  private async run(
    key: string,
    title: string,
    apply: (state: ControlState) => ControlState,
    request: () => Promise<ControlState>,
  ): Promise<boolean> {
    const previous = this.snapshot.state;

    if (previous === null) return false;

    const pending: PendingTrackChange = {
      id: ++this.sequence,
      apply,
    };

    this.pending = [...this.pending, pending];
    this.patch({ state: apply(previous) });

    try {
      const state = await request();

      this.removePending(pending);
      const current = this.snapshot.state;

      if (
        current === null ||
        state.revision >= current.revision ||
        state.uptimeMs < current.uptimeMs
      )
        this.patch({
          phase: "ready",
          state: applyPending(state, this.pending),
          failedAttempts: 0,
          updatedAt: this.context.now(),
        });

      return true;
    } catch (error) {
      this.removePending(pending);
      await this.restore();
      this.notify(failureToast(title, error, key));
      return false;
    }
  }

  private removePending(pending: PendingTrackChange): void {
    this.pending = this.pending.filter((entry) => entry.id !== pending.id);
  }

  private async restore(): Promise<void> {
    try {
      const state = await this.context.api.getState();
      const current = this.snapshot.state;

      if (
        current === null ||
        state.revision >= current.revision ||
        state.uptimeMs < current.uptimeMs
      )
        this.patch({
          state: applyPending(state, this.pending),
          phase: "ready",
          updatedAt: this.context.now(),
        });
    } catch {}
  }

  private notify(input: Parameters<ActionContext["notify"]>[0]): void {
    this.context.notify(input);
  }

  private get snapshot() {
    return this.context.getSnapshot();
  }

  private patch(change: Parameters<ActionContext["patch"]>[0]): void {
    this.context.patch(change);
  }
}
