import { useRef, type ReactElement } from "react";

import type { ControlTransport } from "../../../../../api/client";
import { tickToX } from "../../midi/utils/midi-roll-geometry";
import { useImperativePlayhead } from "../../../hooks/use-imperative-playhead";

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
  const initialRef = useRef({
    tick: (transport?.positionTicks ?? 0) - clipStartTick,
    visible: (transport?.positionTicks ?? 0) - clipStartTick >= 0 && (transport?.positionTicks ?? 0) - clipStartTick <= lengthTicks,
    left: tickToX((transport?.positionTicks ?? 0) - clipStartTick, ppq, pixelsPerQuarter),
    absolute: transport?.positionTicks ?? 0,
  });
  const initialTick = initialRef.current.tick;
  const initialVisible = initialRef.current.visible;
  const initialLeft = initialRef.current.left;

  return (
    <div
      ref={ref}
      className="absolute top-[0] bottom-[0] left-[0] z-[8] w-[1px] [background:var(--ih-accent-bright)] shadow-[0_0_6px_rgb(255_194_102_/_55%)] pointer-events-none [will-change:transform] audio-waveform-editor__playhead"
      data-testid="audio-editor-playhead"
      data-visible={initialVisible ? "true" : "false"}
      data-tick={Math.round(initialTick)}
      data-absolute-tick={Math.round(initialRef.current.absolute)}
      data-left-px={initialLeft.toFixed(2)}
      style={{
        transform: `translate3d(${initialLeft}px,0,0)`,
        display: initialVisible ? undefined : "none",
      }}
      aria-hidden="true"
    >
      <span className="absolute top-[0] -left-[5px] w-[11px] h-[9px] [background:var(--ih-accent-bright)] [clip-path:polygon(0_0,_100%_0,_50%_100%)] audio-waveform-editor__playhead-head" />
    </div>
  );
}
