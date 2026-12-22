import { useEffect, useRef } from "react";

import type { ControlTransport } from "../../../api/client";
import { anchorFor, interpolateTick, nowMs } from "../utils/playhead-model";
import { shouldResyncPlayhead } from "./use-imperative-playhead";
import { tickToPx } from "../utils/timeline-model";

interface NumberRef {
  current: number;
}

interface FollowPlayheadOptions {
  readonly element: HTMLDivElement | null;
  readonly transport: ControlTransport | null;
  readonly ppq: number;
  readonly pixelsPerQuarter: number;
  readonly enabled: boolean;
  readonly manualScrollUntilRef: NumberRef;
  readonly lastProgrammaticScrollRef: NumberRef;
}

const PAUSE_FOLLOW_MS = 4000;

export function useFollowPlayhead({
  element,
  transport,
  ppq,
  pixelsPerQuarter,
  enabled,
  manualScrollUntilRef,
  lastProgrammaticScrollRef,
}: FollowPlayheadOptions): void {
  const playing = transport?.playing === true;
  const position = transport?.positionTicks ?? 0;
  const bpm = transport?.bpm ?? 120;
  const loopEnabled = transport?.loop.enabled === true;
  const loopStart = transport?.loop.startTick ?? 0;
  const loopEnd = transport?.loop.endTick ?? 0;
  const transportRef = useRef(transport);
  const ppqRef = useRef(ppq);
  const zoomRef = useRef(pixelsPerQuarter);
  const anchorRef = useRef(anchorFor(transport, ppq, nowMs()));

  transportRef.current = transport;
  ppqRef.current = ppq;
  zoomRef.current = pixelsPerQuarter;

  useEffect(() => {
    const now = nowMs();
    const next = anchorFor(transportRef.current, ppq, now);

    if (shouldResyncPlayhead(anchorRef.current, next, now))
      anchorRef.current = next;
  }, [bpm, loopEnabled, loopEnd, loopStart, playing, position, ppq]);

  useEffect(() => {
    if (enabled && playing) manualScrollUntilRef.current = 0;
  }, [enabled, manualScrollUntilRef, playing]);

  useEffect(() => {
    if (element === null) return undefined;

    const pause = (): void => {
      manualScrollUntilRef.current = nowMs() + PAUSE_FOLLOW_MS;
    };

    const onScroll = (): void => {
      if (Math.abs(element.scrollLeft - lastProgrammaticScrollRef.current) > 2)
        pause();
    };

    element.addEventListener("scroll", onScroll, { passive: true });
    element.addEventListener("pointerdown", pause, true);
    element.addEventListener("wheel", pause, { passive: true });

    return () => {
      element.removeEventListener("scroll", onScroll);
      element.removeEventListener("pointerdown", pause, true);
      element.removeEventListener("wheel", pause);
    };
  }, [element, lastProgrammaticScrollRef, manualScrollUntilRef]);

  useEffect(() => {
    if (element === null || !enabled || !playing) return undefined;

    let frame = 0;

    const step = (): void => {
      const now = nowMs();

      if (now >= manualScrollUntilRef.current) {
        const anchor = anchorRef.current;

        if (anchor.playing) {
          const tick = interpolateTick(anchor, now, ppqRef.current);
          const px = tickToPx(tick, ppqRef.current, zoomRef.current);
          const width = element.clientWidth;

          if (width > 0) {
            const left = element.scrollLeft;
            const leftEdge = left + width * 0.05;
            const rightEdge = left + width * 0.8;

            if (px < leftEdge || px > rightEdge) {
              element.scrollLeft = Math.max(0, px - width * 0.2);
              lastProgrammaticScrollRef.current = element.scrollLeft;
            }
          }
        }
      }

      frame = requestAnimationFrame(step);
    };

    frame = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(frame);
    };
  }, [
    element,
    enabled,
    lastProgrammaticScrollRef,
    manualScrollUntilRef,
    playing,
  ]);
}
