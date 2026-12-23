import { useMemo } from "react";
import type {
  KeyboardEvent as ReactKeyboardEvent,
  PointerEvent as ReactPointerEvent,
  ReactElement,
} from "react";

import type { ControlArrangementMidiNote } from "../../../../../api/client";
import {
  MIDI_ROLL_ROW_HEIGHT,
  pitchToY,
  tickToX,
} from "../utils/midi-roll-geometry";

interface PianoRollLoopLayerProps {
  readonly clipLengthTicks: number;
  readonly notes: readonly ControlArrangementMidiNote[];
  readonly loopEnabled: boolean;
  readonly loopLength: number;
  readonly loopDraftActive: boolean;
  readonly ppq: number;
  readonly pixelsPerQuarter: number;
  readonly contentWidth: number;
  readonly onLoopPointerDown: (event: ReactPointerEvent<HTMLElement>) => void;
  readonly onLoopKeyDown: (event: ReactKeyboardEvent<HTMLElement>) => void;
}

interface GhostRect {
  readonly key: string;
  readonly left: number;
  readonly width: number;
  readonly top: number;
}

export function PianoRollLoopLayer({
  clipLengthTicks,
  notes,
  loopEnabled,
  loopLength,
  loopDraftActive,
  ppq,
  pixelsPerQuarter,
  contentWidth,
  onLoopPointerDown,
  onLoopKeyDown,
}: PianoRollLoopLayerProps): ReactElement {
  const ghostRects = useMemo((): GhostRect[] => {
    if (!loopEnabled || loopLength <= 0 || loopLength >= clipLengthTicks)
      return [];

    const rects: GhostRect[] = [];

    for (
      let offset = loopLength;
      offset < clipLengthTicks && rects.length < 300;
      offset += loopLength
    ) {
      for (const note of notes) {
        if (note.startTick >= loopLength) continue;

        const start = note.startTick + offset;

        if (start >= clipLengthTicks) continue;

        const duration = Math.min(note.durationTicks, clipLengthTicks - start);

        rects.push({
          key: `${note.id}-ghost-${String(offset)}`,
          left: tickToX(start, ppq, pixelsPerQuarter),
          width: Math.max(2, tickToX(duration, ppq, pixelsPerQuarter)),
          top: pitchToY(note.pitch) + 1,
        });
      }
    }

    return rects;
  }, [clipLengthTicks, loopEnabled, loopLength, notes, pixelsPerQuarter, ppq]);
  const shadeLeft = tickToX(loopLength, ppq, pixelsPerQuarter);
  const shadeWidth = Math.max(
    0,
    tickToX(clipLengthTicks - loopLength, ppq, pixelsPerQuarter),
  );
  const handleLeft = Math.max(
    0,
    Math.min(contentWidth - 8, tickToX(loopLength, ppq, pixelsPerQuarter) - 4),
  );

  return (
    <>
      {loopEnabled && loopLength < clipLengthTicks ? (
        <div
          className="pointer-events-none absolute top-[0] bottom-[0] z-[2] [border-left:1px_dashed_var(--ab-orange)] [background:rgb(0_0_0_/_38%)] midi-piano-roll__loop-shade"
          data-testid="piano-roll-loop-shade"
          data-loop-length-ticks={loopLength}
          style={{ left: shadeLeft, width: shadeWidth }}
          aria-hidden="true"
        >
          <span className="absolute left-[5px] top-[3px] border border-[var(--ab-line)] bg-[var(--ab-row)] px-[4px] py-[1px] text-[9px] font-bold uppercase tracking-[0.04em] text-[var(--ab-orange-bright)] [font-family:var(--ih-mono)] whitespace-nowrap midi-piano-roll__loop-shade-label">
            Loop repeat
          </span>
        </div>
      ) : null}
      {ghostRects.map((rect) => (
        <div
          key={rect.key}
          className="pointer-events-none absolute z-[2] border-box border border-dashed border-[var(--ab-line-soft)] bg-[rgb(255_255_255_/_6%)] opacity-[0.6] midi-piano-roll__ghost-note"
          data-testid="piano-roll-ghost-note"
          style={{
            left: rect.left,
            width: rect.width,
            top: rect.top,
            height: MIDI_ROLL_ROW_HEIGHT - 1,
          }}
          aria-hidden="true"
        />
      ))}
      {loopEnabled ? (
        <div
          className={`absolute top-[0] bottom-[0] z-[6] flex w-[8px] justify-center p-[0] [border:0] [background:transparent] cursor-ew-resize [touch-action:none] [&_span]:h-[100%] [&_span]:w-[2px] [&_span]:[background:var(--ab-orange)] [&_span]:content-[''] [&:hover_span]:w-[3px] [&:hover_span]:[background:var(--ab-orange-bright)] [&:focus-visible]:[outline:1px_solid_var(--ab-orange)] [&:focus-visible]:outline-offset-[0] midi-piano-roll__loop-handle${loopDraftActive ? " [&_span]:w-[3px] [&_span]:[background:var(--ab-orange-bright)] midi-piano-roll__loop-handle--dragging" : ""}`}
          data-testid="piano-roll-loop-handle"
          data-help="Drag to change the loop end; use the arrow keys when focused."
          data-tick={loopLength}
          data-dragging={loopDraftActive ? "true" : "false"}
          style={{ left: handleLeft }}
          role="slider"
          tabIndex={0}
          aria-label="Loop length in ticks"
          aria-valuemin={1}
          aria-valuemax={clipLengthTicks}
          aria-valuenow={loopLength}
          title="Drag to change loop end"
          onPointerDown={onLoopPointerDown}
          onKeyDown={onLoopKeyDown}
        >
          <span />
        </div>
      ) : null}
    </>
  );
}
