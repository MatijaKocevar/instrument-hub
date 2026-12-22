import type { ControlState } from "../../../api/client";

export type RemoteConnection = "idle" | "connecting" | "ready" | "offline";

export interface RemotePatch {
  readonly id: string;
  readonly name: string;
  readonly instrumentName: string;
  readonly slot: number;
}

export interface RemoteModel {
  readonly applicationName: string;
  readonly patches: readonly RemotePatch[];
  readonly armedSlot: number;
}

export const EMPTY_REMOTE: RemoteModel = {
  applicationName: "Instrument Hub",
  patches: [],
  armedSlot: -1,
};

export function remoteFromState(state: ControlState | null): RemoteModel {
  if (state === null) return EMPTY_REMOTE;

  const trackNames = new Map(
    state.tracks.map((track) => [track.slot, track.name] as const),
  );
  const patches: RemotePatch[] = state.slots.map((slot) => ({
    id: `slot-${String(slot.index)}`,
    name: trackNames.get(slot.index) ?? slot.name,
    instrumentName: slot.name,
    slot: slot.index,
  }));

  return {
    applicationName: state.application.name,
    patches,
    armedSlot: Number.isInteger(state.armedSlot) ? state.armedSlot : -1,
  };
}

export function isRemotePath(pathname: string): boolean {
  return /\/remote\/?$/.test(pathname);
}
