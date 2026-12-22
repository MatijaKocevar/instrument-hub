import type { ControlArrangementClip } from "../../../api/client";
import type { ArrangementLaneTrack } from "../types/arrangement-types";

export interface MarqueeSelectionRange {
  readonly startTick: number;
  readonly endTick: number;
  readonly firstLane: number;
  readonly lastLane: number;
}

export function clipsInMarqueeRange(
  clips: readonly ControlArrangementClip[],
  tracks: readonly ArrangementLaneTrack[],
  range: MarqueeSelectionRange,
): string[] {
  if (range.endTick <= range.startTick) return [];

  const laneByTrack = new Map(
    tracks.map((track, laneIndex) => [track.id, laneIndex]),
  );
  const selected: string[] = [];

  for (const clip of clips) {
    const lane = laneByTrack.get(clip.trackId);

    if (lane === undefined || lane < range.firstLane || lane > range.lastLane)
      continue;

    const clipEnd = clip.startTick + clip.lengthTicks;

    if (clip.startTick < range.endTick && clipEnd > range.startTick)
      selected.push(clip.id);
  }

  return selected;
}
