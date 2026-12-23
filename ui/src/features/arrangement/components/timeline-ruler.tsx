import { useMemo, useRef, useState } from "react";
import type { PointerEvent, ReactElement } from "react";

import { rulerTicksFor } from "../utils/ruler-model";
import {
  pxToTick,
  type TimeSignature,
  type VisibleTickRange,
} from "../utils/timeline-model";
import { snapTick } from "../transport/utils/transport-model";

interface TimelineRulerProps {
  readonly visibleRange: VisibleTickRange;
  readonly ppq: number;
  readonly pixelsPerQuarter: number;
  readonly timeSignature: TimeSignature;
  readonly snapEnabled: boolean;
  readonly snapTicks: number;
  readonly onSeek: (tick: number) => void;
}

const SEEK_THROTTLE_MS = 70;

export function TimelineRuler({
  visibleRange,
  ppq,
  pixelsPerQuarter,
  timeSignature,
  snapEnabled,
  snapTicks,
  onSeek,
}: TimelineRulerProps): ReactElement {
  const ticks = useMemo(
    () => rulerTicksFor(visibleRange, ppq, pixelsPerQuarter, timeSignature),
    [pixelsPerQuarter, ppq, timeSignature, visibleRange],
  );
  const rulerRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);
  const lastSentRef = useRef({ tick: -1, time: 0 });
  const pendingRef = useRef<number | null>(null);
  const [dragging, setDragging] = useState(false);

  const tickAt = (clientX: number): number => {
    const rect = rulerRef.current?.getBoundingClientRect();

    if (rect === undefined) return 0;

    const raw = pxToTick(
      Math.max(0, clientX - rect.left),
      ppq,
      pixelsPerQuarter,
    );

    return snapTick(raw, snapTicks, snapEnabled);
  };

  const sendTick = (tick: number, force: boolean): void => {
    const now = performance.now();
    const last = lastSentRef.current;

    if (!force && now - last.time < SEEK_THROTTLE_MS) {
      pendingRef.current = tick;
      return;
    }

    if (tick === last.tick && !force) return;

    lastSentRef.current = { tick, time: now };
    pendingRef.current = null;
    onSeek(tick);
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>): void => {
    if (event.button !== 0) return;

    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    draggingRef.current = true;
    setDragging(true);

    const tick = tickAt(event.clientX);

    lastSentRef.current = { tick: -1, time: 0 };
    sendTick(tick, true);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>): void => {
    if (!draggingRef.current) return;

    sendTick(tickAt(event.clientX), false);
  };

  const finish = (event: PointerEvent<HTMLDivElement>): void => {
    if (!draggingRef.current) return;

    draggingRef.current = false;
    setDragging(false);

    const pending = pendingRef.current;

    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId);

    if (pending !== null) sendTick(pending, true);
    else sendTick(tickAt(event.clientX), true);
  };

  const cancel = (): void => {
    if (!draggingRef.current) return;

    draggingRef.current = false;
    pendingRef.current = null;
    setDragging(false);
  };

  return (
    <div
      ref={rulerRef}
      className={`relative h-[var(--arrangement-ruler-height)] border-b border-[var(--ab-line)] bg-[var(--ab-stage)] cursor-pointer [touch-action:none] arrangement-ruler${dragging ? " cursor-ew-resize arrangement-ruler--seeking" : ""}`}
      data-testid="arrangement-ruler"
      data-snap-enabled={snapEnabled ? "true" : "false"}
      data-snap-ticks={snapTicks}
      title="Click or drag to seek the playhead"
      data-help="Click or drag along the ruler to move the playhead and seek the timeline."
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={finish}
      onPointerCancel={cancel}
      onLostPointerCapture={cancel}
    >
      {ticks.map((tick) =>
        tick.kind === "bar" ? (
          <div
            key={`bar-${String(tick.tick)}`}
            className="absolute top-[0] bottom-[0] pointer-events-none [border-left:1px_solid_var(--ab-line-soft)] arrangement-ruler__tick arrangement-ruler__tick--bar"
            data-kind="bar"
            data-tick={tick.tick}
            style={{ left: tick.leftPx }}
          >
            <span className="absolute top-[4px] left-[4px] text-[var(--ab-muted)] [font-family:var(--ih-mono)] text-[9px] [font-variant-numeric:tabular-nums] leading-[1.1] whitespace-nowrap max-[900px]:text-[8px] arrangement-ruler__label">
              {tick.label}
            </span>
          </div>
        ) : (
          <div
            key={`beat-${String(tick.tick)}`}
            className="absolute top-[0] bottom-[0] pointer-events-none top-[auto] h-[34%] [border-left:1px_solid_#3b3b3b] arrangement-ruler__tick--beat"
            data-kind="beat"
            data-tick={tick.tick}
            style={{ left: tick.leftPx }}
          />
        ),
      )}
    </div>
  );
}
