import type { ReactElement } from "react";

import type { ControlTransport } from "../../../../api/client";
import { useImperativePlayhead } from "../../useImperativePlayhead";
import { tickToX } from "./midiRollGeometry";

interface PianoRollPlayheadProps {
  readonly transport: ControlTransport | null;
  readonly clipStartTick: number;
  readonly lengthTicks: number;
  readonly ppq: number;
  readonly pixelsPerQuarter: number;
}

export function PianoRollPlayhead({
  transport,
  clipStartTick,
  lengthTicks,
  ppq,
  pixelsPerQuarter,
}: PianoRollPlayheadProps): ReactElement {
  const ref = useImperativePlayhead<HTMLDivElement>(transport, ppq, (tick) => {
    const relativeTick = tick - clipStartTick;
    return {
      tick: relativeTick,
      absoluteTick: tick,
      left: tickToX(relativeTick, ppq, pixelsPerQuarter),
      visible: relativeTick >= 0 && relativeTick <= lengthTicks,
    };
  });
  const initialTick = (transport?.positionTicks ?? 0) - clipStartTick;
  const initialVisible = initialTick >= 0 && initialTick <= lengthTicks;
  const initialLeft = tickToX(initialTick, ppq, pixelsPerQuarter);

  return (
    <div
      ref={ref}
      className="midi-piano-roll__playhead"
      data-testid="piano-roll-playhead"
      data-visible={initialVisible ? "true" : "false"}
      data-tick={Math.round(initialTick)}
      data-absolute-tick={Math.round(transport?.positionTicks ?? 0)}
      data-left-px={initialLeft.toFixed(2)}
      style={{
        transform: `translateX(${initialLeft}px)`,
        display: initialVisible ? undefined : "none",
      }}
      aria-hidden="true"
    >
      <span className="midi-piano-roll__playhead-head" />
    </div>
  );
}
