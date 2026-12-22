import { useMemo } from "react";
import type { ReactElement } from "react";

import type { ControlArrangementMidiClip } from "../../../api/client";

const MAX_PREVIEW_NOTES = 360;

interface NoteRect {
  readonly key: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly opacity: number;
}

function previewNotes(clip: ControlArrangementMidiClip): NoteRect[] {
  const length = Math.max(1, clip.lengthTicks);
  const loopLength =
    clip.loopLengthTicks !== undefined && clip.loopLengthTicks > 0
      ? clip.loopLengthTicks
      : length;
  const repeats = Math.min(256, Math.max(1, Math.ceil(length / loopLength)));
  const pitches = clip.notes.map((note) => note.pitch);
  const minPitch = pitches.length > 0 ? Math.min(...pitches) : 60;
  const maxPitch = pitches.length > 0 ? Math.max(...pitches) : 60;
  const range = Math.max(1, maxPitch - minPitch);
  const height = Math.max(1.2, Math.min(3.4, 14 / Math.max(4, range)));
  const rects: NoteRect[] = [];

  for (let repeat = 0; repeat < repeats; repeat += 1) {
    const offset = repeat * loopLength;

    for (const note of clip.notes) {
      if (rects.length >= MAX_PREVIEW_NOTES) return rects;

      const start = note.startTick + offset;

      if (start >= length) continue;

      const remaining = length - start;
      const duration = Math.max(1, Math.min(note.durationTicks, remaining));
      const normalised = (note.pitch - minPitch) / range;

      rects.push({
        key: `${note.id}-${repeat}`,
        x: (start / length) * 100,
        y: 22 - normalised * 18 - height / 2,
        width: Math.max(0.5, (duration / length) * 100),
        height,
        opacity:
          0.45 + (Math.min(127, Math.max(1, note.velocity)) / 127) * 0.55,
      });
    }
  }

  return rects;
}

export function MidiClipPreview({
  clip,
}: {
  readonly clip: ControlArrangementMidiClip;
}): ReactElement {
  const rects = useMemo(() => previewNotes(clip), [clip]);
  const loopLength = clip.loopLengthTicks ?? clip.lengthTicks;

  return (
    <div
      className="relative w-[100%] h-[100%] overflow-hidden arrangement-clip__preview text-[var(--ih-text-bright)] arrangement-clip__preview--midi"
      data-testid="clip-midi-preview"
      data-note-count={clip.notes.length}
      data-loop-length-ticks={loopLength}
    >
      {rects.length === 0 ? (
        <span className="absolute bottom-[2px] left-[4px] text-[var(--ih-muted)] text-[9px] arrangement-clip__preview-empty">
          No notes
        </span>
      ) : (
        <svg
          className="block w-[100%] h-[100%] arrangement-clip__svg"
          viewBox="0 0 100 24"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {rects.map((rect) => (
            <rect
              key={rect.key}
              x={rect.x}
              y={rect.y}
              width={rect.width}
              height={rect.height}
              rx={0.4}
              fill="currentColor"
              opacity={rect.opacity}
            />
          ))}
        </svg>
      )}
    </div>
  );
}
