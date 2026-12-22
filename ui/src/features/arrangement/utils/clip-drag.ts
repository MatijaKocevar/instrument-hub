import type { ControlArrangementClip } from "../../../api/client";
import type { ArrangementLaneTrack } from "../types/arrangement-types";
import type { SnapSettings } from "./pointer";
import { snapTickWith } from "./snap";

export type ClipTrimEdge = "start" | "end";
export type ClipDragMode = "move" | "trim-start" | "trim-end";
export type DropFeedback =
  "neutral" | "disabled" | "origin" | "compatible" | "incompatible";

export interface MovePlan {
  readonly startTick: number;
  readonly deltaTicks: number;
}

export interface GroupMovePlan {
  readonly deltaTicks: number;
  readonly starts: ReadonlyMap<string, number>;
}

export function planMove(
  originStartTick: number,
  rawDeltaTicks: number,
  snap: SnapSettings,
): MovePlan {
  const target = Math.max(0, originStartTick + rawDeltaTicks);
  const startTick = Math.max(0, snapTickWith(snap, target));

  return { startTick, deltaTicks: startTick - originStartTick };
}

export function planGroupMove(
  clips: readonly ControlArrangementClip[],
  primaryClipId: string,
  rawDeltaTicks: number,
  snap: SnapSettings,
): GroupMovePlan {
  const primary =
    clips.find((clip) => clip.id === primaryClipId) ?? clips[0] ?? null;

  if (primary === null) return { deltaTicks: 0, starts: new Map() };

  const earliestStart = Math.min(...clips.map((clip) => clip.startTick));
  const baseDelta = planMove(primary.startTick, rawDeltaTicks, snap).deltaTicks;
  const deltaTicks = Math.max(baseDelta, -earliestStart);
  const starts = new Map<string, number>();

  for (const clip of clips)
    starts.set(clip.id, Math.max(0, clip.startTick + deltaTicks));

  return { deltaTicks, starts };
}

export function isClipCompatibleWithTrack(
  clip: Pick<ControlArrangementClip, "type" | "trackId">,
  track: ArrangementLaneTrack,
): boolean {
  if (clip.trackId === track.id) return true;

  return !track.empty && track.recordMode === clip.type;
}

export function incompatibleLaneMessage(
  clipType: ControlArrangementClip["type"],
  track: ArrangementLaneTrack,
): string {
  if (track.empty)
    return "Empty tracks cannot receive clips — add an instrument or audio source first";

  return clipType === "midi"
    ? `MIDI clips cannot move to ${track.name} (audio track)`
    : `Audio clips cannot move to ${track.name} (MIDI track)`;
}

export function dropFeedbackForTrack(
  activeDrag: boolean,
  multiSelect: boolean,
  clip: Pick<ControlArrangementClip, "type" | "trackId">,
  track: ArrangementLaneTrack,
  originTrackId: string,
  hoveredTrackId: string | null,
  hoveredCompatible: boolean | null,
): DropFeedback {
  if (!activeDrag) return "neutral";
  if (multiSelect) return track.id === originTrackId ? "origin" : "neutral";
  if (track.id === originTrackId) return "origin";
  if (track.id === hoveredTrackId)
    return hoveredCompatible === false ? "incompatible" : "compatible";

  return isClipCompatibleWithTrack(clip, track) ? "neutral" : "disabled";
}
