import { useEffect, useRef } from "react";
import type { RefObject } from "react";

import type { ControlTransport } from "../../../api/client";
import {
  anchorFor,
  interpolateTick,
  nowMs,
  type PlayheadAnchor,
} from "../utils/playhead-model";

export interface PlayheadRenderState {
  readonly tick: number;
  readonly left: number;
  readonly visible?: boolean;
  readonly absoluteTick?: number;
}

const META_INTERVAL_MS = 200;
const RESYNC_THRESHOLD_TICKS = 960;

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
  const anchorRef = useRef<PlayheadAnchor>(anchorFor(transport, ppq, nowMs()));
  const lastMetaRef = useRef(0);
  const position = transport?.positionTicks ?? 0;
  const playing = transport?.playing === true;
  const bpm = transport?.bpm ?? 120;
  const loopEnabled = transport?.loop.enabled === true;
  const loopStart = transport?.loop.startTick ?? 0;
  const loopEnd = transport?.loop.endTick ?? 0;

  computeRef.current = compute;
  ppqRef.current = ppq;

  const apply = (tick: number, forceMeta = false): void => {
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
  };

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
      apply(frozenTick, true);
      return;
    }

    if (!shouldResyncPlayhead(previous, next, now)) {
      apply(interpolateTick(previous, now, ppq));
      return;
    }

    anchorRef.current = next;
    apply(next.tick, true);
  }, [bpm, loopEnabled, loopEnd, loopStart, playing, position, ppq]);

  useEffect(() => {
    if (!playing) return undefined;

    let frame = 0;

    const update = (): void => {
      apply(interpolateTick(anchorRef.current, nowMs(), ppqRef.current));
      frame = requestAnimationFrame(update);
    };

    frame = requestAnimationFrame(update);

    return () => {
      cancelAnimationFrame(frame);
    };
  }, [playing, ppq]);

  return ref;
}
