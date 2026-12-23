import { useMemo, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent, ReactElement } from "react";

import { snapTickToGrid } from "../../../utils/snap";
import type { TimeSignature } from "../../../utils/timeline-model";
import { tickToX, xToTick } from "../../midi/utils/midi-roll-geometry";
import { audioRulerTicksFor } from "../utils/audio-editor-geometry";

interface AudioWaveformRulerProps {
  readonly clipStartTick: number;
  readonly lengthTicks: number;
  readonly ppq: number;
  readonly pixelsPerQuarter: number;
  readonly timeSignature: TimeSignature;
  readonly snapEnabled: boolean;
  readonly snapTicks: number;
  readonly onSeek: (relativeTick: number) => void;
}

const SEEK_THROTTLE_MS = 70;

export function AudioWaveformRuler({
  clipStartTick,
  lengthTicks,
  ppq,
  pixelsPerQuarter,
  timeSignature,
  snapEnabled,
  snapTicks,
  onSeek,
}: AudioWaveformRulerProps): ReactElement {
  const ticks = useMemo(
    () => audioRulerTicksFor(clipStartTick, lengthTicks, ppq, timeSignature),
    [clipStartTick, lengthTicks, ppq, timeSignature],
  );
  const rulerRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);
  const lastSentRef = useRef({ tick: -1, time: 0 });
  const pendingRef = useRef<number | null>(null);
  const [dragging, setDragging] = useState(false);

  const tickAt = (clientX: number): number => {
    const rect = rulerRef.current?.getBoundingClientRect();

    if (rect === undefined) return 0;

    const raw = xToTick(clientX - rect.left, ppq, pixelsPerQuarter);
    const snapped = snapEnabled
      ? snapTickToGrid(raw, snapTicks, true)
      : Math.round(raw);

    return Math.min(lengthTicks, Math.max(0, snapped));
  };

  const sendTick = (tick: number, force: boolean): void => {
    const now = performance.now();
    const last = lastSentRef.current;

    if (!force && now - last.time < SEEK_THROTTLE_MS) {
      pendingRef.current = tick;
      return;
    }

    if (!force && tick === last.tick) return;

    lastSentRef.current = { tick, time: now };
    pendingRef.current = null;
    onSeek(tick);
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>): void => {
    if (event.button !== 0) return;

    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    draggingRef.current = true;
    setDragging(true);
    lastSentRef.current = { tick: -1, time: 0 };
    sendTick(tickAt(event.clientX), true);
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>): void => {
    if (!draggingRef.current) return;

    sendTick(tickAt(event.clientX), false);
  };

  const finish = (event: ReactPointerEvent<HTMLDivElement>): void => {
    if (!draggingRef.current) return;

    draggingRef.current = false;
    setDragging(false);

    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId);

    const pending = pendingRef.current;

    if (pending !== null) sendTick(pending, true);
    else sendTick(tickAt(event.clientX), true);
  };

  return (
    <div
      ref={rulerRef}
      className={`relative h-[100%] w-[100%] cursor-pointer [touch-action:none] select-none audio-waveform-editor__ruler${dragging ? " cursor-ew-resize audio-waveform-editor__ruler--seeking" : ""}`}
      data-testid="audio-editor-ruler"
      data-dragging={dragging ? "true" : "false"}
      data-clip-start-tick={clipStartTick}
      data-length-ticks={lengthTicks}
      data-help="Click or drag to move the playhead to a position within the audio clip."
      title="Click or drag to seek the playhead"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={finish}
      onPointerCancel={finish}
    >
      {ticks.map((tick) => {
        const left = tickToX(tick.tick, ppq, pixelsPerQuarter);

        if (tick.kind === "beat" && tick.label.length === 0 && left < 0)
          return null;

        const tickClass =
          tick.kind === "bar"
            ? "[border-left:1px_solid_var(--ab-line-soft)]"
            : "[border-left:1px_solid_var(--ab-canvas)]";

        return (
          <div
            key={`${tick.kind}-${String(tick.tick)}`}
            className={`pointer-events-none absolute top-[0] bottom-[0] ${tickClass} audio-waveform-editor__ruler-tick audio-waveform-editor__ruler-tick--${tick.kind}`}
            data-tick={tick.tick}
            data-kind={tick.kind}
            style={{ left }}
          >
            {tick.label.length > 0 ? (
              <span className="absolute left-[4px] top-[4px] text-[9px] leading-[1.1] text-[var(--ab-muted)] [font-family:var(--ih-mono)] [font-variant-numeric:tabular-nums] whitespace-nowrap audio-waveform-editor__ruler-label">
                {tick.label}
              </span>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
