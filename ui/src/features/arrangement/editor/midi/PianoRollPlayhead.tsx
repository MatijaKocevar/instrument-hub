import type { ReactElement } from "react";

import type { ControlTransport } from "../../../../api/client";
import { usePlayheadTick } from "../../usePlayheadTick";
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
  const absoluteTick = usePlayheadTick(transport, ppq);
  const relativeTick = absoluteTick - clipStartTick;
  const visible = relativeTick >= 0 && relativeTick <= lengthTicks;
  const left = tickToX(relativeTick, ppq, pixelsPerQuarter);

  return (
    <div
      className="midi-piano-roll__playhead"
      data-testid="piano-roll-playhead"
      data-visible={visible ? "true" : "false"}
      data-tick={Math.round(relativeTick)}
      data-absolute-tick={Math.round(absoluteTick)}
      data-left-px={left.toFixed(2)}
      style={{
        transform: `translateX(${left}px)`,
        display: visible ? undefined : "none",
      }}
      aria-hidden="true"
    >
      <span className="midi-piano-roll__playhead-head" />
    </div>
  );
}
