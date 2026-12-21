import type { ReactElement } from "react";

import type { ControlTransport } from "../../../../api/client";
import { tickToX } from "../midi/midiRollGeometry";
import { usePlayheadTick } from "../../usePlayheadTick";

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
  const absoluteTick = usePlayheadTick(transport, ppq);
  const relativeTick = absoluteTick - clipStartTick;
  const visible = relativeTick >= 0 && relativeTick <= lengthTicks;
  const left = tickToX(relativeTick, ppq, pixelsPerQuarter);

  return (
    <div
      className="audio-waveform-editor__playhead"
      data-testid="audio-editor-playhead"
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
      <span className="audio-waveform-editor__playhead-head" />
    </div>
  );
}
