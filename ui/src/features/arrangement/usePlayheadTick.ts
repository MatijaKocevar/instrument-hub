import { useEffect, useRef, useState } from "react";

import type { ControlTransport } from "../../api/client";
import { PPQ_TICKS_PER_QUARTER } from "./timelineModel";

function nowMs(): number {
  return typeof performance === "undefined" ? Date.now() : performance.now();
}

export function usePlayheadTick(transport: ControlTransport | null): number {
  const position = transport?.positionTicks ?? 0;
  const playing = transport?.playing === true;
  const bpm = transport?.bpm ?? 120;
  const loopEnabled = transport?.loop.enabled === true;
  const loopStart = transport?.loop.startTick ?? 0;
  const loopEnd = transport?.loop.endTick ?? 0;
  const [tick, setTick] = useState(position);
  const anchorRef = useRef({ tick: position, time: nowMs() });

  useEffect(() => {
    anchorRef.current = { tick: position, time: nowMs() };
    setTick(position);
  }, [bpm, loopEnabled, loopEnd, loopStart, playing, position]);

  useEffect(() => {
    if (!playing) return undefined;

    let frame = 0;

    const update = (): void => {
      const anchor = anchorRef.current;
      const elapsedSeconds = Math.max(0, (nowMs() - anchor.time) / 1000);
      let next =
        anchor.tick + elapsedSeconds * (bpm / 60) * PPQ_TICKS_PER_QUARTER;

      if (loopEnabled && loopEnd > loopStart && next >= loopEnd) {
        const length = loopEnd - loopStart;

        next = loopStart + ((next - loopStart) % length);
      }

      setTick(next);
      frame = requestAnimationFrame(update);
    };

    frame = requestAnimationFrame(update);

    return () => {
      cancelAnimationFrame(frame);
    };
  }, [bpm, loopEnabled, loopEnd, loopStart, playing]);

  return tick;
}
