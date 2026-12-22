import { useCallback, useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";

import type { ControlArrangementClip } from "../../../api/client";
import type { ArrangementLaneTrack } from "../types/arrangement-types";
import type { MarqueeRect } from "../types/editing-types";
import {
  clipsInMarqueeRange,
  type MarqueeSelectionRange,
} from "../utils/marquee";
import type { ClipSelectionModel } from "./use-clip-selection";

interface UseLaneMarqueeOptions {
  readonly ppq: number;
  readonly pixelsPerQuarter: number;
  readonly tracks: readonly ArrangementLaneTrack[];
  readonly clips: readonly ControlArrangementClip[];
  readonly selection: ClipSelectionModel;
}

interface MarqueeDrag {
  readonly startX: number;
  readonly startY: number;
  readonly contentLeft: number;
  readonly contentTop: number;
  readonly lanesTop: number;
  readonly laneHeight: number;
  readonly baseSelection: readonly string[];
  readonly additive: boolean;
  moved: boolean;
  lastIdsKey: string;
}

export interface LaneMarqueeController {
  readonly marquee: MarqueeRect | null;
  readonly beginLane: (
    event: ReactPointerEvent<HTMLElement>,
    track: ArrangementLaneTrack,
  ) => void;
}

export function useLaneMarquee(
  options: UseLaneMarqueeOptions,
): LaneMarqueeController {
  const latest = useRef(options);
  const dragRef = useRef<MarqueeDrag | null>(null);
  const [marquee, setMarquee] = useState<MarqueeRect | null>(null);

  latest.current = options;

  const beginLane = useCallback(
    (
      event: ReactPointerEvent<HTMLElement>,
      _track: ArrangementLaneTrack,
    ): void => {
      if (event.button !== 0) return;

      const target = event.currentTarget;
      const content = target.closest(
        '[data-testid="arrangement-timeline-content"]',
      );
      const lanes = target.closest('[data-testid="arrangement-lanes"]');

      if (!(content instanceof HTMLElement) || !(lanes instanceof HTMLElement))
        return;

      const contentRect = content.getBoundingClientRect();
      const lanesRect = lanes.getBoundingClientRect();
      const current = latest.current;

      dragRef.current = {
        startX: event.clientX,
        startY: event.clientY,
        contentLeft: contentRect.left,
        contentTop: contentRect.top,
        lanesTop: lanesRect.top,
        laneHeight:
          current.tracks.length > 0
            ? lanesRect.height / current.tracks.length
            : 0,
        baseSelection:
          event.shiftKey || event.ctrlKey || event.metaKey
            ? [...current.selection.selectedIds]
            : [],
        additive: event.shiftKey || event.ctrlKey || event.metaKey,
        moved: false,
        lastIdsKey: "",
      };
    },
    [],
  );

  useEffect(() => {
    const onPointerMove = (event: PointerEvent): void => {
      const internal = dragRef.current;

      if (internal === null) return;

      const current = latest.current;
      const dx = event.clientX - internal.startX;
      const dy = event.clientY - internal.startY;

      if (!internal.moved) {
        if (Math.hypot(dx, dy) < 4) return;

        internal.moved = true;
      }

      const laneCount = Math.max(1, current.tracks.length);
      const lanesBottom = internal.lanesTop + internal.laneHeight * laneCount;
      const x1 = Math.min(internal.startX, event.clientX);
      const x2 = Math.max(internal.startX, event.clientX);
      const y1 = Math.max(
        internal.lanesTop,
        Math.min(internal.startY, event.clientY),
      );
      const y2 = Math.min(
        lanesBottom,
        Math.max(internal.startY, event.clientY),
      );
      const left = Math.max(internal.contentLeft, x1);
      const right = Math.max(internal.contentLeft + 1, x2);
      const rect: MarqueeRect = {
        left: left - internal.contentLeft,
        top: y1 - internal.contentTop,
        width: Math.max(1, right - left),
        height: Math.max(1, y2 - y1),
      };
      const startTick = Math.max(
        0,
        Math.floor((rect.left / current.pixelsPerQuarter) * current.ppq),
      );
      const endTick = Math.max(
        startTick + 1,
        Math.ceil(
          ((rect.left + rect.width) / current.pixelsPerQuarter) * current.ppq,
        ),
      );
      const laneAt = (y: number): number =>
        internal.laneHeight <= 0
          ? 0
          : Math.max(
              0,
              Math.min(
                laneCount - 1,
                Math.floor((y - internal.lanesTop) / internal.laneHeight),
              ),
            );
      const range: MarqueeSelectionRange = {
        startTick,
        endTick,
        firstLane: laneAt(y1),
        lastLane: laneAt(Math.max(y1, y2 - 0.01)),
      };
      const ids = clipsInMarqueeRange(current.clips, current.tracks, range);
      const merged = internal.additive
        ? [...new Set([...internal.baseSelection, ...ids])]
        : ids;
      const key = merged.join("\u0000");

      setMarquee(rect);

      if (key !== internal.lastIdsKey) {
        internal.lastIdsKey = key;
        current.selection.set(merged);
      }
    };

    const finish = (): void => {
      const internal = dragRef.current;

      if (internal === null) return;

      dragRef.current = null;
      setMarquee(null);
      const current = latest.current;

      if (!internal.moved && !internal.additive) current.selection.clear();
    };

    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== "Escape" || dragRef.current === null) return;

      event.preventDefault();
      event.stopPropagation();
      const internal = dragRef.current;

      dragRef.current = null;
      setMarquee(null);
      latest.current.selection.set(internal.baseSelection);
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", finish);
    window.addEventListener("keydown", onKeyDown, true);

    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", finish);
      window.removeEventListener("keydown", onKeyDown, true);
    };
  }, []);

  return { marquee, beginLane };
}
