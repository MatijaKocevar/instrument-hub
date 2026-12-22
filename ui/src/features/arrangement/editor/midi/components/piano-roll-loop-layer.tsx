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
          className="absolute top-[0] bottom-[0] z-[2] [border-left:1px_dashed_rgb(224_160_60_/_55%)] [background:repeating-linear-gradient(_135deg,_rgb(224_160_60_/_11%)_0_6px,_rgb(224_160_60_/_3%)_6px_12px_)] pointer-events-none midi-piano-roll__loop-shade"
          data-testid="piano-roll-loop-shade"
          data-loop-length-ticks={loopLength}
          style={{ left: shadeLeft, width: shadeWidth }}
          aria-hidden="true"
        >
          <span className="absolute top-[3px] left-[5px] p-[1px_4px] [border:1px_solid_rgb(224_160_60_/_45%)] rounded-[3px] [background:rgb(20_18_14_/_85%)] text-[var(--ih-accent-bright)] [font-family:var(--ih-mono)] text-[8px] font-bold tracking-[0.04em] uppercase whitespace-nowrap midi-piano-roll__loop-shade-label">
            Loop repeat
          </span>
        </div>
      ) : null}
      {ghostRects.map((rect) => (
        <div
          key={rect.key}
          className="absolute z-[2] border-box [border:1px_dashed_rgb(255_255_255_/_28%)] rounded-[2px] [background:rgb(255_255_255_/_8%)] opacity-[0.55] pointer-events-none midi-piano-roll__ghost-note"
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
          className={`absolute top-[0] bottom-[0] z-[6] flex justify-center w-[8px] p-[0] [border:0] [background:transparent] cursor-ew-resize [touch-action:none] [&_span]:w-[2px] [&_span]:h-[100%] [&_span]:rounded-[1px] [&_span]:[background:var(--ih-accent-bright)] [&_span]:shadow-[0_0_5px_rgb(255_194_102_/_55%)] [&:hover_span]:w-[3px] [&:hover_span]:[background:#ffd899] [&:hover_span]:shadow-[0_0_8px_rgb(255_194_102_/_85%)] [&:focus-visible]:[outline:1px_solid_var(--ih-accent-bright)] [&:focus-visible]:outline-offset-[0] midi-piano-roll__loop-handle${loopDraftActive ? " [&_span]:w-[3px] [&_span]:[background:#ffd899] [&_span]:shadow-[0_0_8px_rgb(255_194_102_/_85%)] midi-piano-roll__loop-handle--dragging" : ""}`}
          data-testid="piano-roll-loop-handle"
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
