import type { ReactElement } from "react";

import type { ControlTransport } from "../../api/client";
import { tickToPx } from "./timelineModel";
import { useImperativePlayhead } from "./useImperativePlayhead";

interface PlayheadProps {
  readonly transport: ControlTransport | null;
  readonly ppq: number;
  readonly pixelsPerQuarter: number;
}

export function Playhead({
  transport,
  ppq,
  pixelsPerQuarter,
}: PlayheadProps): ReactElement {
  const ref = useImperativePlayhead<HTMLDivElement>(transport, ppq, (tick) => ({
    tick,
    left: tickToPx(tick, ppq, pixelsPerQuarter),
  }));
  const initialTick = transport?.positionTicks ?? 0;
  const initialLeft = tickToPx(initialTick, ppq, pixelsPerQuarter);

  return (
    <div
      ref={ref}
      className="arrangement-playhead"
      data-testid="arrangement-playhead"
      data-tick={Math.round(initialTick)}
      data-left-px={initialLeft.toFixed(2)}
      data-playing={transport?.playing === true ? "true" : "false"}
      style={{ transform: `translateX(${initialLeft}px)` }}
      aria-hidden="true"
    >
      <span className="arrangement-playhead__head" />
    </div>
  );
}
