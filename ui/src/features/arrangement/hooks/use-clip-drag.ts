import { useCallback, useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";

import type { ArrangementClipPatch } from "../../../api/arrangement";
import type {
  ControlArrangementAudioClip,
  ControlArrangementClip,
} from "../../../api/client";
import type { ArrangementLaneTrack } from "../types/arrangement-types";
import type { DragPreviewState } from "../types/editing-types";
import {
  incompatibleLaneMessage,
  isClipCompatibleWithTrack,
  type ClipDragMode,
} from "../utils/clip-drag";
import type { TrimPlan } from "../utils/clip-trim";
import {
  buildMultiMovePreview,
  buildSingleMovePreview,
  buildTrimPreview,
} from "../utils/drag-preview";
import {
  laneIndexAtY,
  pointerDeltaTicks,
  pointerTickFromContent,
} from "../utils/pointer";
import type { ClipSelectionModel } from "./use-clip-selection";

interface UseClipDragOptions {
  readonly ppq: number;
  readonly pixelsPerQuarter: number;
  readonly snapEnabled: boolean;
  readonly snapTicks: number;
  readonly tracks: readonly ArrangementLaneTrack[];
  readonly clips: readonly ControlArrangementClip[];
  readonly selectedIds: readonly string[];
  readonly editingLocked: boolean;
  readonly selection: ClipSelectionModel;
  readonly assetLengthFor: (clip: ControlArrangementAudioClip) => number | null;
  readonly onUpdateClip: (
    clipId: string,
    patch: ArrangementClipPatch,
  ) => Promise<boolean>;
  readonly onMoveClip: (
    clipId: string,
    move: { startTick?: number; trackId?: string },
  ) => Promise<boolean>;
  readonly onBlockedEdit: (message: string) => void;
}

interface InternalDrag {
  readonly mode: ClipDragMode;
  readonly clip: ControlArrangementClip;
  readonly affectedClips: readonly ControlArrangementClip[];
  readonly originTrackId: string;
  readonly startX: number;
  readonly startY: number;
  readonly contentLeft: number;
  readonly lanesTop: number;
  readonly laneHeight: number;
  readonly collapseOnClick: boolean;
  moved: boolean;
  lastValidTrackId: string;
  hoveredTrackId: string | null;
  preview: DragPreviewState | null;
  trimPlan: TrimPlan | null;
  groupStarts: ReadonlyMap<string, number> | null;
}

export interface ClipDragController {
  readonly drag: DragPreviewState | null;
  readonly beginMove: (
    event: ReactPointerEvent<HTMLElement>,
    clip: ControlArrangementClip,
  ) => void;
  readonly beginTrim: (
    event: ReactPointerEvent<HTMLElement>,
    clip: ControlArrangementClip,
    edge: "start" | "end",
  ) => void;
  readonly cancel: () => boolean;
}

export function useClipDrag(options: UseClipDragOptions): ClipDragController {
  const latest = useRef(options);
  const dragRef = useRef<InternalDrag | null>(null);
  const [drag, setDrag] = useState<DragPreviewState | null>(null);

  latest.current = options;

  const cancel = useCallback((): boolean => {
    if (dragRef.current === null) return false;

    dragRef.current = null;
    setDrag(null);
    return true;
  }, []);

  const begin = useCallback(
    (
      event: ReactPointerEvent<HTMLElement>,
      clip: ControlArrangementClip,
      mode: ClipDragMode,
    ): void => {
      if (event.button !== 0) return;

      event.preventDefault();
      event.stopPropagation();
      const current = latest.current;
      const modifier = event.shiftKey || event.ctrlKey || event.metaKey;

      if (mode === "move" && modifier) {
        current.selection.toggle(clip.id);
        return;
      }

      const alreadySelected = current.selectedIds.includes(clip.id);

      if (!alreadySelected) current.selection.selectOnly(clip.id);

      if (current.editingLocked) {
        current.onBlockedEdit(
          "Editing is locked while recording — stop recording first",
        );
        return;
      }

      const target = event.currentTarget;
      const content = target.closest(
        '[data-testid="arrangement-timeline-content"]',
      );
      const lanes = target.closest('[data-testid="arrangement-lanes"]');

      if (!(content instanceof HTMLElement) || !(lanes instanceof HTMLElement))
        return;

      const contentRect = content.getBoundingClientRect();
      const lanesRect = lanes.getBoundingClientRect();
      const laneHeight =
        current.tracks.length > 0
          ? lanesRect.height / current.tracks.length
          : 0;
      const selectedClips = current.clips.filter((candidate) =>
        current.selectedIds.includes(candidate.id),
      );
      const base =
        mode === "move" && alreadySelected && selectedClips.length > 1
          ? selectedClips
          : [clip];
      const affectedClips = base.some((entry) => entry.id === clip.id)
        ? base
        : [...base, clip];

      dragRef.current = {
        mode,
        clip,
        affectedClips,
        originTrackId: clip.trackId,
        startX: event.clientX,
        startY: event.clientY,
        contentLeft: contentRect.left,
        lanesTop: lanesRect.top,
        laneHeight,
        collapseOnClick:
          mode === "move" &&
          !modifier &&
          alreadySelected &&
          current.selectedIds.length > 1,
        moved: false,
        lastValidTrackId: clip.trackId,
        hoveredTrackId: null,
        preview: null,
        trimPlan: null,
        groupStarts: null,
      };
    },
    [],
  );

  const beginMove = useCallback(
    (event: ReactPointerEvent<HTMLElement>, clip: ControlArrangementClip) => {
      begin(event, clip, "move");
    },
    [begin],
  );

  const beginTrim = useCallback(
    (
      event: ReactPointerEvent<HTMLElement>,
      clip: ControlArrangementClip,
      edge: "start" | "end",
    ) => {
      begin(event, clip, edge === "start" ? "trim-start" : "trim-end");
    },
    [begin],
  );

  useEffect(() => {
    const onPointerMove = (event: PointerEvent): void => {
      const internal = dragRef.current;

      if (internal === null) return;

      const current = latest.current;
      const dx = event.clientX - internal.startX;
      const dy = event.clientY - internal.startY;

      if (!internal.moved) {
        if (Math.hypot(dx, dy) < 3) return;

        internal.moved = true;
      }

      const snap = {
        enabled: current.snapEnabled,
        ticks: current.snapTicks,
      };
      const deltaTicks = pointerDeltaTicks(
        dx,
        current.ppq,
        current.pixelsPerQuarter,
      );

      if (internal.mode === "move") {
        if (internal.affectedClips.length > 1) {
          const built = buildMultiMovePreview({
            clip: internal.clip,
            affectedClips: internal.affectedClips,
            deltaTicks,
            snap,
            originTrackId: internal.originTrackId,
          });

          internal.groupStarts = built.starts;
          internal.preview = built.preview;
          setDrag(built.preview);
          return;
        }

        const laneIndex = laneIndexAtY(
          event.clientY,
          internal.lanesTop,
          internal.laneHeight,
          current.tracks.length,
        );
        const hoveredTrack =
          laneIndex === null ? null : (current.tracks[laneIndex] ?? null);
        const hoveredCompatible =
          hoveredTrack === null
            ? null
            : isClipCompatibleWithTrack(internal.clip, hoveredTrack);

        if (hoveredTrack !== null && hoveredCompatible === true)
          internal.lastValidTrackId = hoveredTrack.id;

        internal.hoveredTrackId = hoveredTrack?.id ?? null;

        const blocked =
          hoveredTrack !== null &&
          hoveredCompatible === false &&
          hoveredTrack.id !== internal.originTrackId;
        const preview = buildSingleMovePreview({
          clip: internal.clip,
          deltaTicks,
          snap,
          originTrackId: internal.originTrackId,
          targetTrackId: internal.lastValidTrackId,
          hoveredTrackId: hoveredTrack?.id ?? null,
          hoveredCompatible,
          blocked,
        });

        internal.preview = preview;
        setDrag(preview);
        return;
      }

      const edge = internal.mode === "trim-start" ? "start" : "end";
      const rawTick = pointerTickFromContent(
        event.clientX,
        internal.contentLeft,
        current.ppq,
        current.pixelsPerQuarter,
      );
      const assetLength =
        internal.clip.type === "audio"
          ? current.assetLengthFor(internal.clip)
          : null;
      const built = buildTrimPreview({
        clip: internal.clip,
        edge,
        rawTick,
        snap,
        assetLengthSamples: assetLength,
      });

      internal.trimPlan = built.plan;
      internal.preview = built.preview;
      setDrag(built.preview);
    };

    const onPointerUp = (): void => {
      const internal = dragRef.current;

      if (internal === null) return;

      dragRef.current = null;
      setDrag(null);
      const current = latest.current;

      if (!internal.moved) {
        if (internal.collapseOnClick)
          current.selection.selectOnly(internal.clip.id);

        return;
      }

      const preview = internal.preview;

      if (preview === null) return;

      if (internal.mode === "move") {
        if (preview.blocked) {
          const hovered = current.tracks.find(
            (track) => track.id === preview.hoveredTrackId,
          );

          if (hovered !== undefined)
            current.onBlockedEdit(
              incompatibleLaneMessage(internal.clip.type, hovered),
            );

          return;
        }

        if (internal.affectedClips.length > 1) {
          const starts = internal.groupStarts;

          if (starts === null) return;

          for (const entry of internal.affectedClips) {
            const startTick = starts.get(entry.id);

            if (startTick === undefined || startTick === entry.startTick)
              continue;

            void current.onMoveClip(entry.id, { startTick });
          }

          return;
        }

        const move: { startTick?: number; trackId?: string } = {};

        if (preview.startTick !== internal.clip.startTick)
          move.startTick = preview.startTick;

        if (preview.targetTrackId !== internal.clip.trackId)
          move.trackId = preview.targetTrackId;

        if (move.startTick !== undefined || move.trackId !== undefined)
          void current.onMoveClip(internal.clip.id, move);

        return;
      }

      const plan = internal.trimPlan;

      if (plan !== null && plan.changed)
        void current.onUpdateClip(internal.clip.id, plan.patch);
    };

    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== "Escape" || dragRef.current === null) return;

      event.preventDefault();
      event.stopPropagation();
      dragRef.current = null;
      setDrag(null);
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    window.addEventListener("keydown", onKeyDown, true);

    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      window.removeEventListener("keydown", onKeyDown, true);
    };
  }, []);

  return { drag, beginMove, beginTrim, cancel };
}
