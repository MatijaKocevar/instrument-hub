import { useEffect, useRef } from "react";
import type { RefObject } from "react";

import { useMeterStore } from "../../grid";
import {
  anchorForLive,
  interpolateTick,
  nowMs,
  resolveLiveTransport,
} from "../utils/playhead-model";
import { tickToPx } from "../utils/timeline-model";

interface LiveClipWidthOptions {
  readonly live: boolean;
  readonly ppq: number;
  readonly pixelsPerQuarter: number;
  readonly startTick: number;
  readonly lengthTicks: number;
}

export function useLiveClipWidth({
  live,
  ppq,
  pixelsPerQuarter,
  startTick,
  lengthTicks,
}: LiveClipWidthOptions): RefObject<HTMLDivElement | null> {
  const ref = useRef<HTMLDivElement | null>(null);
  const store = useMeterStore();

  useEffect(() => {
    let timer = 0;
    const baseEndTick = startTick + lengthTicks;
    let lastWidth = "";

    const apply = (): void => {
      const element = ref.current;

      if (element === null) return;

      let endTick = baseEndTick;

      if (live) {
        const liveTransport = resolveLiveTransport(store.getSnapshot());

        if (liveTransport !== null && liveTransport.playing === true) {
          const anchor = anchorForLive(liveTransport, ppq);
          const tick = interpolateTick(anchor, nowMs(), ppq);

          endTick = Math.max(endTick, tick);
        }
      }

      const width = `${String(
        Math.max(
          4,
          tickToPx(Math.max(1, endTick - startTick), ppq, pixelsPerQuarter),
        ),
      )}px`;

      if (width !== lastWidth) {
        lastWidth = width;
        element.style.width = width;
      }
    };

    apply();

    if (live) {
      const liveTransport = resolveLiveTransport(store.getSnapshot());

      if (liveTransport !== null && liveTransport.playing === true)
        timer = window.setInterval(apply, 100);
    }

    return () => {
      if (timer !== 0) window.clearInterval(timer);
    };
  }, [lengthTicks, live, pixelsPerQuarter, ppq, startTick, store]);

  return ref;
}
