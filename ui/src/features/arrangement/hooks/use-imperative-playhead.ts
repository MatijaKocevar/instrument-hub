import { useEffect, useRef } from "react";
import type { RefObject } from "react";

import type { ControlTransport } from "../../../api/client";
import { anchorFor, interpolateTick, nowMs } from "../utils/playhead-model";

export interface PlayheadRenderState {
  readonly tick: number;
  readonly left: number;
  readonly visible?: boolean;
  readonly absoluteTick?: number;
}

export function useImperativePlayhead<T extends HTMLElement>(
  transport: ControlTransport | null,
  ppq: number,
  compute: (tick: number) => PlayheadRenderState,
): RefObject<T | null> {
  const ref = useRef<T | null>(null);
  const computeRef = useRef(compute);
  const ppqRef = useRef(ppq);
  const anchorRef = useRef(anchorFor(transport, ppq, nowMs()));
  const position = transport?.positionTicks ?? 0;
  const playing = transport?.playing === true;
  const bpm = transport?.bpm ?? 120;
  const loopEnabled = transport?.loop.enabled === true;
  const loopStart = transport?.loop.startTick ?? 0;
  const loopEnd = transport?.loop.endTick ?? 0;

  computeRef.current = compute;
  ppqRef.current = ppq;

  const apply = (tick: number): void => {
    const element = ref.current;

    if (element === null) return;

    const render = computeRef.current(tick);

    element.style.transform = `translateX(${render.left}px)`;

    if (render.visible !== undefined)
      element.style.display = render.visible ? "" : "none";

    element.dataset.tick = String(Math.round(render.tick));
    element.dataset.leftPx = render.left.toFixed(2);

    if (render.visible !== undefined)
      element.dataset.visible = render.visible ? "true" : "false";

    if (render.absoluteTick !== undefined)
      element.dataset.absoluteTick = String(Math.round(render.absoluteTick));
  };

  useEffect(() => {
    anchorRef.current = anchorFor(transport, ppq, nowMs());
    apply(anchorRef.current.tick);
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
