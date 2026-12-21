import type { ReactElement } from "react";

import type { ControlTransport } from "../../api/client";
import { tickToPx } from "./timelineModel";
import { usePlayheadTick } from "./usePlayheadTick";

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
  const tick = usePlayheadTick(transport, ppq);
  const left = tickToPx(tick, ppq, pixelsPerQuarter);

  return (
    <div
      className="arrangement-playhead"
      data-testid="arrangement-playhead"
      data-tick={Math.round(tick)}
      data-left-px={left.toFixed(2)}
      data-playing={transport?.playing === true ? "true" : "false"}
      style={{ transform: `translateX(${left}px)` }}
      aria-hidden="true"
    >
      <span className="arrangement-playhead__head" />
    </div>
  );
}
