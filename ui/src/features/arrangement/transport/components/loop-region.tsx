import { useRef, useState } from "react";
import type { PointerEvent, ReactElement } from "react";

import type { ControlTransport } from "../../../../api/client";
import { pxToTick, tickToPx } from "../../utils/timeline-model";
import {
  moveLoopRange,
  resizeLoopRange,
  type LoopRange,
} from "../utils/transport-model";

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
      className={`absolute top-[0] bottom-[0] z-[2] pointer-events-none arrangement-loop${loop.enabled ? "" : " arrangement-loop--disabled"}${preview !== null ? " arrangement-loop--dragging" : ""}${locked ? " opacity-[0.78] arrangement-loop--locked" : ""}`}
      data-testid="arrangement-loop-region"
      data-enabled={loop.enabled ? "true" : "false"}
      data-start-tick={range.startTick}
      data-end-tick={range.endTick}
      data-dragging={preview !== null ? "true" : "false"}
      style={{ left, width }}
    >
      <span
        className="absolute top-[var(--arrangement-ruler-height)] bottom-[0] left-[0] right-[0] [border-right:1px_solid_rgb(224_160_60_/_35%)] [border-left:1px_solid_rgb(224_160_60_/_35%)] [background:rgb(224_160_60_/_7%)] [.arrangement-loop--disabled_&]:[border-color:rgb(160_160_160_/_22%)] [.arrangement-loop--disabled_&]:[background:rgb(160_160_160_/_4%)] arrangement-loop__shade"
        aria-hidden="true"
      />
      <div
        className="absolute top-[0] right-[10px] left-[10px] h-[11px] [border-top:3px_solid_var(--ih-accent-bright)] [border-right:1px_solid_rgb(255_194_102_/_55%)] [border-left:1px_solid_rgb(255_194_102_/_55%)] [background:rgb(224_160_60_/_16%)] pointer-events-auto cursor-grab [touch-action:none] [.arrangement-loop--disabled_&]:[border-top-style:dashed] [.arrangement-loop--disabled_&]:[border-top-color:#9a8c72] [.arrangement-loop--disabled_&]:[border-right-color:rgb(160_160_160_/_35%)] [.arrangement-loop--disabled_&]:[border-left-color:rgb(160_160_160_/_35%)] [.arrangement-loop--disabled_&]:[background:rgb(160_160_160_/_8%)] [.arrangement-loop--dragging_&]:cursor-grabbing [.arrangement-loop--dragging_&]:[background:rgb(224_160_60_/_26%)] [.arrangement-loop--locked_&]:pointer-events-none [.arrangement-loop--locked_&]:cursor-default arrangement-loop__bracket"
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
        className="absolute top-[0] bottom-[0] flex items-stretch justify-center w-[11px] p-[0] [border:0] [background:transparent] pointer-events-auto cursor-ew-resize [touch-action:none] [&_span]:w-[4px] [&_span]:rounded-[2px] [&_span]:[background:var(--ih-accent-bright)] [&_span]:shadow-[0_0_5px_rgb(255_194_102_/_55%)] [.arrangement-loop--disabled_&_span]:[background:#9a8c72] [.arrangement-loop--disabled_&_span]:shadow-none [.arrangement-loop--locked_&]:pointer-events-none [.arrangement-loop--locked_&]:cursor-default arrangement-loop__handle left-[0] arrangement-loop__handle--start"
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
        className="absolute top-[0] bottom-[0] flex items-stretch justify-center w-[11px] p-[0] [border:0] [background:transparent] pointer-events-auto cursor-ew-resize [touch-action:none] [&_span]:w-[4px] [&_span]:rounded-[2px] [&_span]:[background:var(--ih-accent-bright)] [&_span]:shadow-[0_0_5px_rgb(255_194_102_/_55%)] [.arrangement-loop--disabled_&_span]:[background:#9a8c72] [.arrangement-loop--disabled_&_span]:shadow-none [.arrangement-loop--locked_&]:pointer-events-none [.arrangement-loop--locked_&]:cursor-default arrangement-loop__handle right-[0] arrangement-loop__handle--end"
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
        <span
          className="absolute top-[13px] left-[14px] text-[var(--ih-accent-bright)] [font-family:var(--ih-mono)] text-[8px] font-bold tracking-[0.06em] pointer-events-none [.arrangement-loop--disabled_&]:text-[var(--ih-dim)] arrangement-loop__label"
          aria-hidden="true"
        >
          {loop.enabled ? "LOOP" : "LOOP OFF"}
        </span>
      ) : null}
    </div>
  );
}
