import { useEffect, useRef } from "react";

import type { ControlTransport } from "../../../api/client";
import { useMeterStore, type MeterTransportReading } from "../../grid";
import {
  anchorFor,
  anchorForLive,
  interpolateTick,
  nowMs,
  resolveLiveTransport,
  type PlayheadAnchor,
} from "../utils/playhead-model";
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
  const store = useMeterStore();
  const transportRef = useRef(transport);
  const ppqRef = useRef(ppq);
  const zoomRef = useRef(pixelsPerQuarter);
  const enabledRef = useRef(enabled);
  const anchorRef = useRef<PlayheadAnchor>(anchorFor(transport, ppq, nowMs()));
  const syncRef = useRef<() => void>(() => {});
  const playing = transport?.playing === true;
  const position = transport?.positionTicks ?? 0;
  const bpm = transport?.bpm ?? 120;
  const loopEnabled = transport?.loop.enabled === true;
  const loopStart = transport?.loop.startTick ?? 0;
  const loopEnd = transport?.loop.endTick ?? 0;

  transportRef.current = transport;
  ppqRef.current = ppq;
  zoomRef.current = pixelsPerQuarter;
  enabledRef.current = enabled;

  useEffect(() => {
    const now = nowMs();
    const next = anchorFor(transportRef.current, ppq, now);

    if (shouldResyncPlayhead(anchorRef.current, next, now))
      anchorRef.current = next;

    syncRef.current();
  }, [bpm, loopEnabled, loopEnd, loopStart, playing, position, ppq]);

  useEffect(() => {
    if (!enabled) return;

    const live = resolveLiveTransport(store.getSnapshot());

    if (live === null && playing) manualScrollUntilRef.current = 0;
  }, [enabled, manualScrollUntilRef, playing, store]);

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
    if (element === null) return undefined;

    let frame = 0;

    const readLive = (): MeterTransportReading | null =>
      resolveLiveTransport(store.getSnapshot());

    const isPlaying = (): boolean => {
      const live = readLive();
      return live !== null
        ? live.playing === true && anchorRef.current.playing
        : anchorRef.current.playing;
    };

    const currentAnchor = (): PlayheadAnchor => {
      const live = readLive();
      return live !== null
        ? anchorForLive(live, ppqRef.current)
        : anchorRef.current;
    };

    const step = (): void => {
      frame = 0;
      const now = nowMs();
      const playingNow = isPlaying();

      if (
        playingNow &&
        enabledRef.current &&
        now >= manualScrollUntilRef.current
      ) {
        const anchor = currentAnchor();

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

      if (playingNow && enabledRef.current && isPlaying())
        frame = requestAnimationFrame(step);
    };

    const sync = (): void => {
      if (!enabledRef.current) {
        if (frame !== 0) {
          cancelAnimationFrame(frame);
          frame = 0;
        }
        return;
      }

      if (isPlaying()) {
        if (frame === 0) frame = requestAnimationFrame(step);
      } else if (frame !== 0) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    };

    const initialLive = readLive();
    let lastLivePresent = initialLive !== null;
    let lastLivePlaying = initialLive !== null && initialLive.playing === true;

    const unsubscribe = store.subscribe(() => {
      const live = readLive();
      const present = live !== null;
      const livePlaying = present && live.playing === true;

      if (present === lastLivePresent && livePlaying === lastLivePlaying)
        return;

      const started = livePlaying && !(lastLivePresent && lastLivePlaying);

      lastLivePresent = present;
      lastLivePlaying = livePlaying;

      if (started && enabledRef.current) manualScrollUntilRef.current = 0;

      sync();
    });

    if (enabledRef.current && isPlaying()) manualScrollUntilRef.current = 0;

    syncRef.current = sync;
    sync();

    return () => {
      unsubscribe();
      if (frame !== 0) cancelAnimationFrame(frame);
      syncRef.current = () => {};
    };
  }, [
    element,
    enabled,
    lastProgrammaticScrollRef,
    manualScrollUntilRef,
    store,
  ]);
}
