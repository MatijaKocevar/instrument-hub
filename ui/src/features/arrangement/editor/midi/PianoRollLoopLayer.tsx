import { useMemo } from "react";
import type {
  KeyboardEvent as ReactKeyboardEvent,
  PointerEvent as ReactPointerEvent,
  ReactElement,
} from "react";

import type { ControlArrangementMidiNote } from "../../../../api/client";
import { MIDI_ROLL_ROW_HEIGHT, pitchToY, tickToX } from "./midiRollGeometry";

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
          className="midi-piano-roll__loop-shade"
          data-testid="piano-roll-loop-shade"
          data-loop-length-ticks={loopLength}
          style={{ left: shadeLeft, width: shadeWidth }}
          aria-hidden="true"
        >
          <span className="midi-piano-roll__loop-shade-label">Loop repeat</span>
        </div>
      ) : null}
      {ghostRects.map((rect) => (
        <div
          key={rect.key}
          className="midi-piano-roll__ghost-note"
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
          className={`midi-piano-roll__loop-handle${loopDraftActive ? " midi-piano-roll__loop-handle--dragging" : ""}`}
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
