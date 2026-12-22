import { useRef, type ReactElement } from "react";

import type { ControlTransport } from "../../../api/client";
import { tickToPx } from "../utils/timeline-model";
import { useImperativePlayhead } from "../hooks/use-imperative-playhead";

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
  const initialRef = useRef({
    tick: transport?.positionTicks ?? 0,
    left: tickToPx(transport?.positionTicks ?? 0, ppq, pixelsPerQuarter),
  });
  const initialTick = initialRef.current.tick;
  const initialLeft = initialRef.current.left;

  return (
    <div
      ref={ref}
      className="absolute top-[0] bottom-[0] left-[0] z-[5] w-[1px] [background:var(--ih-accent-bright)] shadow-[0_0_6px_rgb(255_194_102_/_55%)] pointer-events-none [will-change:transform] arrangement-playhead"
      data-testid="arrangement-playhead"
      data-tick={Math.round(initialTick)}
      data-left-px={initialLeft.toFixed(2)}
      data-playing={transport?.playing === true ? "true" : "false"}
      style={{ transform: `translate3d(${initialLeft}px,0,0)` }}
      aria-hidden="true"
    >
      <span className="absolute top-[0] -left-[5px] w-[11px] h-[9px] [background:var(--ih-accent-bright)] [clip-path:polygon(0_0,_100%_0,_50%_100%)] arrangement-playhead__head" />
    </div>
  );
}
