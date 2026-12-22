import { useEffect, useRef, useState } from "react";

import type { ControlTransport } from "../../../api/client";
import {
  anchorFor,
  interpolateTick,
  nowMs,
  type PlayheadAnchor,
} from "../utils/playhead-model";
import { PPQ_TICKS_PER_QUARTER } from "../utils/timeline-model";

export function usePlayheadTick(
  transport: ControlTransport | null,
  ppq = PPQ_TICKS_PER_QUARTER,
  minIntervalMs = 0,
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
    let lastUpdate = 0;

    const update = (): void => {
      const now = nowMs();

      if (minIntervalMs <= 0 || now - lastUpdate >= minIntervalMs) {
        lastUpdate = now;
        setTick(interpolateTick(anchorRef.current, now, ppq));
      }

      frame = requestAnimationFrame(update);
    };

    frame = requestAnimationFrame(update);

    return () => {
      cancelAnimationFrame(frame);
    };
  }, [minIntervalMs, playing, ppq]);

  return tick;
}
