import { useCallback, useEffect, useRef, type ReactElement } from "react";

import { variantClass } from "../../../../class-variants";
import type { ControlTransport } from "../../../../api/client";
import { useMeterStore, type MeterTransportReading } from "../../../grid";
import {
  anchorFor,
  anchorForLive,
  interpolateTick,
  nowMs,
  resolveLiveTransport,
  type PlayheadAnchor,
} from "../../utils/playhead-model";
import type { TimeSignature } from "../../utils/timeline-model";
import { shouldResyncPlayhead } from "../../hooks/use-imperative-playhead";
import { formatLoopSummary, positionAtTick } from "../utils/transport-model";

interface PositionDisplayProps {
  readonly transport: ControlTransport | null;
  readonly ppq: number;
  readonly timeSignature: TimeSignature;
  readonly recordingState: string;
}

export function PositionDisplay({
  transport,
  ppq,
  timeSignature,
  recordingState,
}: PositionDisplayProps): ReactElement {
  const store = useMeterStore();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const labelRef = useRef<HTMLSpanElement | null>(null);
  const ppqRef = useRef(ppq);
  const signatureRef = useRef(timeSignature);
  const fallbackAnchorRef = useRef<PlayheadAnchor>(
    anchorFor(transport, ppq, nowMs()),
  );
  const syncRef = useRef<() => void>(() => {});
  const initialRef = useRef({
    tick: Math.round(transport?.positionTicks ?? 0),
    playing: transport?.playing === true ? "true" : "false",
    label: positionAtTick(transport?.positionTicks ?? 0, ppq, timeSignature)
      .label,
  });

  ppqRef.current = ppq;
  signatureRef.current = timeSignature;

  const position = transport?.positionTicks ?? 0;
  const playing = transport?.playing === true;
  const bpm = transport?.bpm ?? 120;
  const loopEnabled = transport?.loop.enabled === true;
  const loopStart = transport?.loop.startTick ?? 0;
  const loopEnd = transport?.loop.endTick ?? 0;

  const apply = useCallback((tick: number, playingNow: boolean): void => {
    const root = rootRef.current;

    if (root === null) return;

    const tickText = String(Math.round(tick));

    if (root.dataset.tick !== tickText) root.dataset.tick = tickText;

    const playingText = playingNow ? "true" : "false";

    if (root.dataset.playing !== playingText)
      root.dataset.playing = playingText;

    const label = labelRef.current;

    if (label !== null) {
      const nextLabel = positionAtTick(
        tick,
        ppqRef.current,
        signatureRef.current,
      ).label;

      if (label.textContent !== nextLabel) label.textContent = nextLabel;
    }
  }, []);

  useEffect(() => {
    let frame = 0;

    const readLive = (): MeterTransportReading | null =>
      resolveLiveTransport(store.getSnapshot());

    const isPlaying = (): boolean => {
      const live = readLive();
      return live !== null
        ? live.playing === true
        : fallbackAnchorRef.current.playing;
    };

    const draw = (): void => {
      const now = nowMs();
      const ppqNow = ppqRef.current;
      const live = readLive();

      if (live !== null) {
        const anchor = anchorForLive(live, ppqNow);
        const pauseRequested =
          anchor.playing && !fallbackAnchorRef.current.playing;

        apply(
          pauseRequested ? anchor.tick : interpolateTick(anchor, now, ppqNow),
          anchor.playing,
        );
        return;
      }

      const anchor = fallbackAnchorRef.current;
      apply(interpolateTick(anchor, now, ppqNow), anchor.playing);
    };

    const loop = (): void => {
      frame = 0;
      const playingNow = isPlaying();
      draw();
      if (playingNow && isPlaying()) frame = requestAnimationFrame(loop);
    };

    const sync = (): void => {
      if (!isPlaying()) {
        if (frame !== 0) {
          cancelAnimationFrame(frame);
          frame = 0;
        }
        draw();
        return;
      }

      if (frame === 0) frame = requestAnimationFrame(loop);
      draw();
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
        live !== null
          ? live.playing === true
          : fallbackAnchorRef.current.playing;

      if (playingNow && frame !== 0) return;

      sync();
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
    const previous = fallbackAnchorRef.current;

    if (previous.playing && !next.playing) {
      const frozenTick = interpolateTick(previous, now, ppq);

      fallbackAnchorRef.current = {
        ...next,
        tick: frozenTick,
        time: now,
        playing: false,
      };
    } else if (shouldResyncPlayhead(previous, next, now)) {
      fallbackAnchorRef.current = next;
    }

    syncRef.current();
  }, [bpm, loopEnabled, loopEnd, loopStart, playing, position, ppq]);

  useEffect(() => {
    syncRef.current();
  });

  const countingIn = transport?.countingIn === true;
  const recordingActive = transport?.recording === true;
  const finalizing = recordingState === "finalizing";
  const activeRecording =
    recordingActive ||
    recordingState === "recording" ||
    recordingState === "count-in";
  const countingInState = countingIn || recordingState === "count-in";
  const stateKey =
    recordingState === "error"
      ? "error"
      : finalizing
        ? "finalizing"
        : countingInState
          ? "count-in"
          : activeRecording
            ? "recording"
            : playing
              ? "playing"
              : "stopped";
  let stateLabel = "Stopped";

  if (stateKey === "error") stateLabel = "Recording error";
  else if (stateKey === "finalizing") stateLabel = "Finalizing recording";
  else if (stateKey === "count-in") {
    const beats = transport?.countInBeatsRemaining ?? 0;

    stateLabel = beats > 0 ? `Count-in · ${String(beats)} beats` : "Count-in";
  } else if (stateKey === "recording") stateLabel = "Recording";
  else if (stateKey === "playing") stateLabel = "Playing";

  return (
    <div
      ref={rootRef}
      className="flex h-[22px] min-w-[132px] flex-col justify-center gap-0 border border-[var(--ab-line)] bg-[var(--ab-deep)] px-[6px] [font-family:var(--ih-mono)] [font-variant-numeric:tabular-nums] max-[900px]:min-w-[112px] arrangement-position"
      data-testid="arrangement-position"
      data-tick={initialRef.current.tick}
      data-playing={initialRef.current.playing}
      data-state={stateKey}
      data-help-title="Transport position"
      data-help-body="Current bar . beat . sixteenth position. Click or drag the timeline ruler to seek."
    >
      <div className="flex items-baseline gap-[5px] arrangement-position__top">
        <span
          ref={labelRef}
          className="text-[var(--ab-text-bright)] text-[12px] font-bold tracking-[0.02em] leading-[1] arrangement-position__value"
          data-testid="arrangement-position-label"
          title="Bar . Beat . Sixteenth"
        >
          {initialRef.current.label}
        </span>
        <span
          className={`overflow-hidden text-[var(--ab-muted)] [font-family:var(--ih-font)] text-[8px] font-semibold leading-[1] text-ellipsis whitespace-nowrap arrangement-position__state ${variantClass("arrangement-position__state--", stateKey)} arrangement-position__state--${stateKey}`}
          data-testid="arrangement-transport-state"
          data-state={stateKey}
        >
          {stateLabel}
        </span>
      </div>
      <span
        className="overflow-hidden text-[var(--ab-dim)] text-[8px] leading-[1] text-ellipsis whitespace-nowrap arrangement-position__loop"
        data-testid="arrangement-loop-summary"
        data-loop-enabled={transport?.loop.enabled === true ? "true" : "false"}
        data-loop-start={transport?.loop.startTick ?? 0}
        data-loop-end={transport?.loop.endTick ?? 0}
        title="Loop region"
      >
        {formatLoopSummary(transport?.loop, ppq, timeSignature)}
      </span>
    </div>
  );
}
