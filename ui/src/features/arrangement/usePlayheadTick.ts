import { useEffect, useRef, useState } from "react";

import type { ControlTransport } from "../../api/client";
import {
  anchorFor,
  interpolateTick,
  nowMs,
  type PlayheadAnchor,
} from "./playheadModel";
import { PPQ_TICKS_PER_QUARTER } from "./timelineModel";

export function usePlayheadTick(
  transport: ControlTransport | null,
  ppq = PPQ_TICKS_PER_QUARTER,
): number {
  const position = transport?.positionTicks ?? 0;
  const playing = transport?.playing === true;
  const bpm = transport?.bpm ?? 120;
  const loopEnabled = transport?.loop.enabled === true;
  const loopStart = transport?.loop.startTick ?? 0;
  const loopEnd = transport?.loop.endTick ?? 0;
  const [tick, setTick] = useState(position);
  const anchorRef = useRef<PlayheadAnchor>(anchorFor(transport, ppq, nowMs()));
  const transportRef = useRef(transport);
  transportRef.current = transport;

  useEffect(() => {
    anchorRef.current = anchorFor(transportRef.current, ppq, nowMs());
    setTick(position);
  }, [bpm, loopEnabled, loopEnd, loopStart, playing, position, ppq]);

  useEffect(() => {
    if (!playing) return undefined;

    let frame = 0;

    const update = (): void => {
      const next = interpolateTick(anchorRef.current, nowMs(), ppq);

      setTick(next);
      frame = requestAnimationFrame(update);
    };

    frame = requestAnimationFrame(update);

    return () => {
      cancelAnimationFrame(frame);
    };
  }, [playing, ppq]);

  return tick;
}
