import type {
  ControlArrangementClip,
  ControlArrangementSnapshot,
  ControlState,
  ControlTrack,
} from "../../api/client";
import { trackColourForIndex } from "../grid";
import { PPQ_TICKS_PER_QUARTER, type TimeSignature } from "./timelineModel";
import type {
  ArrangementEngineSummary,
  ArrangementLaneTrack,
  TrackClipMap,
} from "./arrangementTypes";

export function buildLaneTracks(
  state: ControlState | null,
  snapshot: ControlArrangementSnapshot | null,
): ArrangementLaneTrack[] {
  if (state === null) return [];

  const runtime = new Map(
    (state.arrangement?.tracks ?? []).map((track) => [track.id, track]),
  );
  const snapshotTracks = new Map(
    (snapshot?.tracks ?? []).map((track) => [track.id, track]),
  );

  return [...(state.tracks ?? [])]
    .sort((left, right) => left.index - right.index)
    .map((track) => {
      const live = runtime.get(track.id) ?? snapshotTracks.get(track.id);
      const recorded = snapshotTracks.get(track.id) ?? live;

      return {
        index: track.index,
        id: track.id,
        name: track.name,
        slot: track.slot,
        colour: trackColourForIndex(track.index),
        instrumentName: track.instrument.name,
        empty: track.instrument.kind === "empty",
        armed: recorded?.armed ?? false,
        recordMode: recorded?.recordMode === "audio" ? "audio" : "midi",
        overdub: recorded?.overdub ?? true,
        midiInput: {
          source: track.midiInput?.source ?? "all",
          channel: track.midiInput?.channel ?? 0,
        },
        midiActivity: {
          count: track.midiActivity?.count ?? 0,
          lastActivityMs: track.midiActivity?.lastActivityMs ?? 0,
        },
        engineReady: live?.ready ?? false,
        engineWarming: live?.warming ?? false,
        engineError: live?.error ?? "",
      };
    });
}

export function groupClipsByTrack(
  clips: readonly ControlArrangementClip[],
): TrackClipMap {
  const byTrack = new Map<string, ControlArrangementClip[]>();
  let maxEndTick = 0;

  for (const clip of clips) {
    const list = byTrack.get(clip.trackId);

    if (list === undefined) byTrack.set(clip.trackId, [clip]);
    else list.push(clip);

    maxEndTick = Math.max(maxEndTick, clip.startTick + clip.lengthTicks);
  }

  return { byTrack, total: clips.length, maxEndTick };
}

export function sharedRouteNames(
  tracks: readonly ArrangementLaneTrack[],
): ReadonlyMap<string, readonly string[]> {
  const groups = new Map<string, ArrangementLaneTrack[]>();

  for (const track of tracks) {
    const key = routeKey(track.midiInput);
    const list = groups.get(key);

    if (list === undefined) groups.set(key, [track]);
    else list.push(track);
  }

  const shared = new Map<string, readonly string[]>();

  for (const track of tracks) {
    const list = groups.get(routeKey(track.midiInput)) ?? [];

    if (list.length > 1)
      shared.set(
        track.id,
        list
          .filter((other) => other.id !== track.id)
          .map((other) => other.name),
      );
  }

  return shared;
}

export function routeKey(
  input: NonNullable<ControlTrack["midiInput"]>,
): string {
  return `${input.source}\u0000${String(input.channel)}`;
}

export function engineSummaryFor(
  state: ControlState | null,
  snapshot: ControlArrangementSnapshot | null,
): ArrangementEngineSummary {
  const runtime = state?.arrangement ?? snapshot;
  const tracks = runtime?.tracks ?? [];

  return {
    active: runtime?.active ?? false,
    ready: runtime?.ready ?? false,
    state: runtime?.playbackState ?? "inactive",
    error: runtime?.playbackError ?? "",
    readyCount: tracks.filter((track) => track.ready).length,
    warmingCount: tracks.filter((track) => track.warming).length,
    errorCount: tracks.filter((track) => track.error.length > 0).length,
    totalCount: tracks.length,
  };
}

export function timeSignatureOf(state: ControlState | null): TimeSignature {
  const signature = state?.transport.timeSignature;

  return {
    numerator: signature?.numerator ?? 4,
    denominator: signature?.denominator ?? 4,
  };
}

export function ppqOf(snapshot: ControlArrangementSnapshot | null): number {
  return snapshot?.ppqTicksPerQuarterNote ?? PPQ_TICKS_PER_QUARTER;
}

export function safeClipColour(colour: string, fallback: string): string {
  return /^#[0-9a-f]{3,8}$/i.test(colour) ? colour : fallback;
}

export function withAlpha(hex: string, alpha: number): string {
  const value = safeClipColour(hex, "#5a6478").slice(1);
  const normalised =
    value.length === 3
      ? value
          .split("")
          .map((part) => part + part)
          .join("")
      : value.slice(0, 6);
  const parsed = Number.parseInt(normalised, 16);
  const red = (parsed >> 16) & 255;
  const green = (parsed >> 8) & 255;
  const blue = parsed & 255;

  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
}
