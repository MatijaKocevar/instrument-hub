import type { ControlArrangementClip } from "../../../api/client";
import type { DragPreviewState } from "../types/editing-types";
import { planGroupMove, planMove, type ClipTrimEdge } from "./clip-drag";
import { planTrimClip, type TrimPlan } from "./clip-trim";
import type { SnapSettings } from "./pointer";

export interface SingleMovePreviewInput {
  readonly clip: ControlArrangementClip;
  readonly deltaTicks: number;
  readonly snap: SnapSettings;
  readonly originTrackId: string;
  readonly targetTrackId: string;
  readonly hoveredTrackId: string | null;
  readonly hoveredCompatible: boolean | null;
  readonly blocked: boolean;
}

export function buildSingleMovePreview(
  input: SingleMovePreviewInput,
): DragPreviewState {
  const plan = planMove(input.clip.startTick, input.deltaTicks, input.snap);
  const previewClip: ControlArrangementClip = {
    ...input.clip,
    startTick: plan.startTick,
    trackId: input.targetTrackId,
  };

  return {
    mode: "move",
    clipId: input.clip.id,
    clipIds: [input.clip.id],
    originTrackId: input.originTrackId,
    targetTrackId: input.targetTrackId,
    startTick: plan.startTick,
    lengthTicks: input.clip.lengthTicks,
    deltaTicks: plan.deltaTicks,
    guideTick: plan.startTick,
    snapGuide: input.snap.enabled,
    hoveredTrackId: input.hoveredTrackId,
    hoveredCompatible: input.hoveredCompatible,
    blocked: input.blocked,
    previewClip,
  };
}

export interface MultiMovePreviewInput {
  readonly clip: ControlArrangementClip;
  readonly affectedClips: readonly ControlArrangementClip[];
  readonly deltaTicks: number;
  readonly snap: SnapSettings;
  readonly originTrackId: string;
}

export interface MultiMovePreview {
  readonly preview: DragPreviewState;
  readonly starts: ReadonlyMap<string, number>;
}

export function buildMultiMovePreview(
  input: MultiMovePreviewInput,
): MultiMovePreview {
  const plan = planGroupMove(
    input.affectedClips,
    input.clip.id,
    input.deltaTicks,
    input.snap,
  );
  const primaryStart = plan.starts.get(input.clip.id) ?? input.clip.startTick;
  const previewClip: ControlArrangementClip = {
    ...input.clip,
    startTick: primaryStart,
  };

  return {
    starts: plan.starts,
    preview: {
      mode: "move",
      clipId: input.clip.id,
      clipIds: input.affectedClips.map((entry) => entry.id),
      originTrackId: input.originTrackId,
      targetTrackId: input.originTrackId,
      startTick: primaryStart,
      lengthTicks: input.clip.lengthTicks,
      deltaTicks: plan.deltaTicks,
      guideTick: primaryStart,
      snapGuide: input.snap.enabled,
      hoveredTrackId: null,
      hoveredCompatible: null,
      blocked: false,
      previewClip,
    },
  };
}

export interface TrimPreviewInput {
  readonly clip: ControlArrangementClip;
  readonly edge: ClipTrimEdge;
  readonly rawTick: number;
  readonly snap: SnapSettings;
  readonly assetLengthSamples: number | null;
}

export interface TrimPreview {
  readonly preview: DragPreviewState;
  readonly plan: TrimPlan;
}

export function buildTrimPreview(input: TrimPreviewInput): TrimPreview {
  const plan = planTrimClip(
    input.clip,
    input.edge,
    input.rawTick,
    input.snap,
    input.assetLengthSamples,
  );

  return {
    plan,
    preview: {
      mode: input.edge === "start" ? "trim-start" : "trim-end",
      clipId: input.clip.id,
      clipIds: [input.clip.id],
      originTrackId: input.clip.trackId,
      targetTrackId: input.clip.trackId,
      startTick: plan.previewClip.startTick,
      lengthTicks: plan.previewClip.lengthTicks,
      deltaTicks: 0,
      guideTick: plan.guideTick,
      snapGuide: input.snap.enabled,
      hoveredTrackId: null,
      hoveredCompatible: null,
      blocked: false,
      previewClip: plan.previewClip,
    },
  };
}
