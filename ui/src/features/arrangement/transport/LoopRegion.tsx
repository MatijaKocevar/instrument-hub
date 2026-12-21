import { useRef, useState } from "react";
import type { PointerEvent, ReactElement } from "react";

import type { ControlTransport } from "../../../api/client";
import { pxToTick, tickToPx } from "../timelineModel";
import {
  moveLoopRange,
  resizeLoopRange,
  type LoopRange,
} from "./transportModel";

interface LoopRegionProps {
  readonly loop: ControlTransport["loop"];
  readonly ppq: number;
  readonly pixelsPerQuarter: number;
  readonly snapEnabled: boolean;
  readonly snapTicks: number;
  readonly locked?: boolean;
  readonly onCommit: (range: LoopRange) => void;
}

type DragMode = "move" | "start" | "end";

interface DragState {
  readonly mode: DragMode;
  readonly origin: LoopRange;
  readonly startX: number;
}

export function LoopRegion({
  loop,
  ppq,
  pixelsPerQuarter,
  snapEnabled,
  snapTicks,
  locked = false,
  onCommit,
}: LoopRegionProps): ReactElement {
  const [preview, setPreview] = useState<LoopRange | null>(null);
  const previewRef = useRef<LoopRange | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const range = preview ?? { startTick: loop.startTick, endTick: loop.endTick };
  const left = tickToPx(range.startTick, ppq, pixelsPerQuarter);
  const width = Math.max(
    2,
    tickToPx(range.endTick - range.startTick, ppq, pixelsPerQuarter),
  );

  const begin = (mode: DragMode, event: PointerEvent<HTMLElement>): void => {
    if (locked || event.button !== 0) return;

    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    const origin = { startTick: loop.startTick, endTick: loop.endTick };
    const next = { ...origin };

    dragRef.current = { mode, origin, startX: event.clientX };
    previewRef.current = next;
    setPreview(next);
  };

  const move = (event: PointerEvent<HTMLElement>): void => {
    const drag = dragRef.current;

    if (drag === null) return;

    const deltaPx = event.clientX - drag.startX;
    const deltaTicks = pxToTick(deltaPx, ppq, pixelsPerQuarter);
    const next =
      drag.mode === "move"
        ? moveLoopRange(drag.origin, deltaTicks, snapTicks, snapEnabled)
        : resizeLoopRange(
            drag.origin,
            drag.mode,
            deltaTicks,
            snapTicks,
            snapEnabled,
          );

    previewRef.current = next;
    setPreview(next);
  };

  const finish = (event: PointerEvent<HTMLElement>): void => {
    const drag = dragRef.current;

    if (drag === null) return;

    dragRef.current = null;

    const next = previewRef.current;

    previewRef.current = null;
    setPreview(null);

    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId);

    if (
      next !== null &&
      (next.startTick !== drag.origin.startTick ||
        next.endTick !== drag.origin.endTick)
    )
      onCommit(next);
  };

  const cancel = (): void => {
    if (dragRef.current === null) return;

    dragRef.current = null;
    previewRef.current = null;
    setPreview(null);
  };

  const pointerProps = {
    onPointerMove: move,
    onPointerUp: finish,
    onPointerCancel: cancel,
    onLostPointerCapture: cancel,
  };

  return (
    <div
      className={`arrangement-loop${loop.enabled ? "" : " arrangement-loop--disabled"}${preview !== null ? " arrangement-loop--dragging" : ""}${locked ? " arrangement-loop--locked" : ""}`}
      data-testid="arrangement-loop-region"
      data-enabled={loop.enabled ? "true" : "false"}
      data-start-tick={range.startTick}
      data-end-tick={range.endTick}
      data-dragging={preview !== null ? "true" : "false"}
      style={{ left, width }}
    >
      <span className="arrangement-loop__shade" aria-hidden="true" />
      <div
        className="arrangement-loop__bracket"
        data-testid="arrangement-loop-bracket"
        title={
          locked
            ? "Stop recording to edit the loop region"
            : "Drag to move the loop region"
        }
        onPointerDown={(event) => {
          begin("move", event);
        }}
        {...pointerProps}
      />
      <button
        type="button"
        className="arrangement-loop__handle arrangement-loop__handle--start"
        data-testid="arrangement-loop-start-handle"
        aria-label="Drag loop start"
        title={locked ? "Stop recording to edit the loop" : "Drag loop start"}
        onPointerDown={(event) => {
          begin("start", event);
        }}
        {...pointerProps}
      >
        <span aria-hidden="true" />
      </button>
      <button
        type="button"
        className="arrangement-loop__handle arrangement-loop__handle--end"
        data-testid="arrangement-loop-end-handle"
        aria-label="Drag loop end"
        title={locked ? "Stop recording to edit the loop" : "Drag loop end"}
        onPointerDown={(event) => {
          begin("end", event);
        }}
        {...pointerProps}
      >
        <span aria-hidden="true" />
      </button>
      {width > 52 ? (
        <span className="arrangement-loop__label" aria-hidden="true">
          {loop.enabled ? "LOOP" : "LOOP OFF"}
        </span>
      ) : null}
    </div>
  );
}
