import { useEffect, useRef, useState } from "react";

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
import { PPQ_TICKS_PER_QUARTER } from "../utils/timeline-model";

const MIN_RENDER_INTERVAL_MS = 50;

export function usePlayheadTick(
  transport: ControlTransport | null,
  ppq = PPQ_TICKS_PER_QUARTER,
  minIntervalMs = MIN_RENDER_INTERVAL_MS,
): number {
  const store = useMeterStore();
  const ppqRef = useRef(ppq);
  const anchorRef = useRef<PlayheadAnchor>(anchorFor(transport, ppq, nowMs()));
  const intervalRef = useRef(Math.max(MIN_RENDER_INTERVAL_MS, minIntervalMs));
  const syncRef = useRef<(forceDraw?: boolean) => void>(() => {});
  const [tick, setTick] = useState(transport?.positionTicks ?? 0);
  const position = transport?.positionTicks ?? 0;
  const playing = transport?.playing === true;
  const bpm = transport?.bpm ?? 120;
  const loopEnabled = transport?.loop.enabled === true;
  const loopStart = transport?.loop.startTick ?? 0;
  const loopEnd = transport?.loop.endTick ?? 0;

  ppqRef.current = ppq;
  intervalRef.current = Math.max(MIN_RENDER_INTERVAL_MS, minIntervalMs);

  useEffect(() => {
    let frame = 0;
    let lastRender = 0;

    const readLive = (): MeterTransportReading | null =>
      resolveLiveTransport(store.getSnapshot());

    const isPlaying = (): boolean => {
      const live = readLive();
      return live !== null ? live.playing === true : anchorRef.current.playing;
    };

    const readTick = (now: number): number => {
      const live = readLive();

      if (live !== null) {
        const anchor = anchorForLive(live, ppqRef.current);

        return anchor.playing && !anchorRef.current.playing
          ? anchor.tick
          : interpolateTick(anchor, now, ppqRef.current);
      }

      return interpolateTick(anchorRef.current, now, ppqRef.current);
    };

    const loop = (): void => {
      frame = 0;
      const now = nowMs();
      const playingNow = isPlaying();

      if (now - lastRender >= intervalRef.current) {
        lastRender = now;
        setTick(readTick(now));
      }

      if (playingNow && isPlaying()) frame = requestAnimationFrame(loop);
    };

    const sync = (forceDraw = false): void => {
      if (!isPlaying()) {
        if (frame !== 0) {
          cancelAnimationFrame(frame);
          frame = 0;
        }
        setTick(readTick(nowMs()));
        return;
      }

      if (frame === 0) frame = requestAnimationFrame(loop);
      if (forceDraw) {
        lastRender = nowMs();
        setTick(readTick(lastRender));
      }
    };

    const liveKey = (live: MeterTransportReading | null): string =>
      live === null
        ? "none"
        : `${String(live.playing)}|${String(live.positionTicks)}|${String(live.bpm)}|${String(live.loopEnabled)}|${String(live.loopStartTick)}|${String(live.loopEndTick)}`;

    let lastLiveKey = liveKey(readLive());

    const unsubscribe = store.subscribe(() => {
      const live = readLive();
      const key = liveKey(live);

      if (key === lastLiveKey) return;

      lastLiveKey = key;
      const playingNow =
        live !== null ? live.playing === true : anchorRef.current.playing;

      if (playingNow && frame !== 0) return;

      sync(true);
    });

    syncRef.current = sync;
    sync(true);

    return () => {
      unsubscribe();
      if (frame !== 0) cancelAnimationFrame(frame);
      syncRef.current = () => {};
    };
  }, [store]);

  useEffect(() => {
    const now = nowMs();
    const next = anchorFor(transport, ppq, now);
    const previous = anchorRef.current;

    if (previous.playing && !next.playing) {
      const frozenTick = interpolateTick(previous, now, ppq);

      anchorRef.current = {
        ...next,
        tick: frozenTick,
        time: now,
        playing: false,
      };
    } else if (shouldResyncPlayhead(previous, next, now)) {
      anchorRef.current = next;
    }

    syncRef.current(true);
  }, [bpm, loopEnabled, loopEnd, loopStart, playing, position, ppq]);

  return tick;
}
