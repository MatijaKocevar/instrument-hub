import type { ReactElement } from "react";

import type { ControlTransport } from "../../../../api/client";
import { tickToX } from "../midi/midiRollGeometry";
import { useImperativePlayhead } from "../../useImperativePlayhead";

interface AudioEditorPlayheadProps {
  readonly transport: ControlTransport | null;
  readonly clipStartTick: number;
  readonly lengthTicks: number;
  readonly ppq: number;
  readonly pixelsPerQuarter: number;
}

export function AudioEditorPlayhead({
  transport,
  clipStartTick,
  lengthTicks,
  ppq,
  pixelsPerQuarter,
}: AudioEditorPlayheadProps): ReactElement {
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
      className="audio-waveform-editor__playhead"
      data-testid="audio-editor-playhead"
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
      <span className="audio-waveform-editor__playhead-head" />
    </div>
  );
}
