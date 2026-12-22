import type { ControlArrangementClip } from "../../../api/client";
import type { ArrangementLaneTrack } from "../types/arrangement-types";
import type { DragPreviewState } from "../types/editing-types";
import { dropFeedbackForTrack, type DropFeedback } from "../utils/clip-drag";
import { tickToPx } from "../utils/timeline-model";
import type { LaneDragGhost } from "../components/track-lane";

interface UseTimelineDragViewOptions {
  readonly drag: DragPreviewState | null;
  readonly renderedByTrack: ReadonlyMap<
    string,
    readonly ControlArrangementClip[]
  >;
  readonly ppq: number;
  readonly pixelsPerQuarter: number;
}

export interface TimelineDragView {
  readonly draggingClipIds: ReadonlySet<string>;
  readonly trimClipId: string | null;
  readonly guideLeft: number | null;
  readonly clipsForTrack: (
    trackId: string,
  ) => readonly ControlArrangementClip[];
  readonly ghostForTrack: (trackId: string) => LaneDragGhost | null;
  readonly feedbackForTrack: (track: ArrangementLaneTrack) => DropFeedback;
}

export function useTimelineDragView({
  drag,
  renderedByTrack,
  ppq,
  pixelsPerQuarter,
}: UseTimelineDragViewOptions): TimelineDragView {
  const singleMove =
    drag !== null && drag.mode === "move" && drag.clipIds.length === 1;
  const multiMove =
    drag !== null && drag.mode === "move" && drag.clipIds.length > 1;
  const trimming = drag !== null && drag.mode !== "move";
  const dragClipIds = new Set(drag?.clipIds ?? []);
  const draggingClipIds = new Set(
    singleMove && drag !== null ? [drag.clipId] : [],
  );
  const trimClipId = trimming ? (drag?.clipId ?? null) : null;

  const clipsForTrack = (
    trackId: string,
  ): readonly ControlArrangementClip[] => {
    const base = renderedByTrack.get(trackId) ?? [];

    if (drag === null) return base;

    return base.map((clip) => {
      if (trimming && clip.id === drag.clipId && drag.previewClip !== null)
        return drag.previewClip;

      if (multiMove && dragClipIds.has(clip.id))
        return {
          ...clip,
          startTick: Math.max(0, clip.startTick + drag.deltaTicks),
        };

      return clip;
    });
  };

  const ghostForTrack = (trackId: string): LaneDragGhost | null => {
    if (
      !singleMove ||
      drag === null ||
      drag.previewClip === null ||
      drag.targetTrackId !== trackId
    )
      return null;

    return {
      clip: drag.previewClip,
      startTick: drag.startTick,
      lengthTicks: drag.lengthTicks,
      incompatible: drag.blocked,
    };
  };

  const feedbackForTrack = (track: ArrangementLaneTrack): DropFeedback => {
    if (!singleMove || drag === null || drag.previewClip === null)
      return "neutral";

    return dropFeedbackForTrack(
      true,
      false,
      { type: drag.previewClip.type, trackId: drag.originTrackId },
      track,
      drag.originTrackId,
      drag.hoveredTrackId,
      drag.hoveredCompatible,
    );
  };

  const guideLeft =
    drag !== null && drag.snapGuide
      ? tickToPx(drag.guideTick, ppq, pixelsPerQuarter)
      : null;

  return {
    draggingClipIds,
    trimClipId,
    guideLeft,
    clipsForTrack,
    ghostForTrack,
    feedbackForTrack,
  };
}
