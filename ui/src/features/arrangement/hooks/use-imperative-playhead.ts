import { useCallback, useEffect, useRef } from "react";
import type { RefObject } from "react";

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

export interface PlayheadRenderState {
  readonly tick: number;
  readonly left: number;
  readonly visible?: boolean;
  readonly absoluteTick?: number;
}

const META_INTERVAL_MS = 200;
const RESYNC_THRESHOLD_TICKS = 48;

export function shouldResyncPlayhead(
  previous: PlayheadAnchor,
  next: PlayheadAnchor,
  now: number,
): boolean {
  if (!previous.playing || !next.playing) return true;

  if (
    previous.bpm !== next.bpm ||
    previous.ppq !== next.ppq ||
    previous.loopEnabled !== next.loopEnabled ||
    previous.loopStartTick !== next.loopStartTick ||
    previous.loopEndTick !== next.loopEndTick
  )
    return true;

  const expected = interpolateTick(previous, now, next.ppq);
  const diff = Math.abs(next.tick - expected);

  return diff > RESYNC_THRESHOLD_TICKS;
}

export function useImperativePlayhead<T extends HTMLElement>(
  transport: ControlTransport | null,
  ppq: number,
  compute: (tick: number) => PlayheadRenderState,
): RefObject<T | null> {
  const ref = useRef<T | null>(null);
  const computeRef = useRef(compute);
  const ppqRef = useRef(ppq);
  const store = useMeterStore();
  const anchorRef = useRef<PlayheadAnchor>(anchorFor(transport, ppq, nowMs()));
  const lastMetaRef = useRef(0);
  const syncRef = useRef<(forceMeta?: boolean) => void>(() => {});
  const position = transport?.positionTicks ?? 0;
  const playing = transport?.playing === true;
  const bpm = transport?.bpm ?? 120;
  const loopEnabled = transport?.loop.enabled === true;
  const loopStart = transport?.loop.startTick ?? 0;
  const loopEnd = transport?.loop.endTick ?? 0;

  computeRef.current = compute;
  ppqRef.current = ppq;

  const apply = useCallback((tick: number, forceMeta = false): void => {
    const element = ref.current;

    if (element === null) return;

    const render = computeRef.current(tick);

    element.style.transform = `translate3d(${render.left}px,0,0)`;

    if (render.visible !== undefined)
      element.style.display = render.visible ? "" : "none";

    const now = nowMs();

    if (!forceMeta && now - lastMetaRef.current < META_INTERVAL_MS) return;

    lastMetaRef.current = now;
    element.dataset.tick = String(Math.round(render.tick));
    element.dataset.leftPx = render.left.toFixed(2);

    if (render.visible !== undefined)
      element.dataset.visible = render.visible ? "true" : "false";

    if (render.absoluteTick !== undefined)
      element.dataset.absoluteTick = String(Math.round(render.absoluteTick));
  }, []);

  useEffect(() => {
    let frame = 0;

    const readLive = (): MeterTransportReading | null =>
      resolveLiveTransport(store.getSnapshot());

    const isPlaying = (): boolean => {
      const live = readLive();
      return live !== null ? live.playing === true : anchorRef.current.playing;
    };

    const draw = (forceMeta: boolean): void => {
      const now = nowMs();
      const ppqNow = ppqRef.current;
      const live = readLive();

      if (live !== null) {
        const anchor = anchorForLive(live, ppqNow);
        const pauseRequested = anchor.playing && !anchorRef.current.playing;

        apply(
          pauseRequested ? anchor.tick : interpolateTick(anchor, now, ppqNow),
          forceMeta || !anchor.playing || pauseRequested,
        );
        return;
      }

      const anchor = anchorRef.current;
      apply(interpolateTick(anchor, now, ppqNow), forceMeta || !anchor.playing);
    };

    const loop = (): void => {
      frame = 0;
      const playingNow = isPlaying();
      draw(!playingNow);
      if (playingNow && isPlaying()) frame = requestAnimationFrame(loop);
    };

    const sync = (forceMeta = false): void => {
      const playingNow = isPlaying();

      if (!playingNow) {
        if (frame !== 0) {
          cancelAnimationFrame(frame);
          frame = 0;
        }
        draw(true);
        return;
      }

      if (frame === 0) frame = requestAnimationFrame(loop);
      draw(forceMeta);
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
    sync();

    return () => {
      unsubscribe();
      if (frame !== 0) cancelAnimationFrame(frame);
      syncRef.current = () => {};
    };
  }, [apply, store]);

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

  useEffect(() => {
    syncRef.current();
  });

  return ref;
}
