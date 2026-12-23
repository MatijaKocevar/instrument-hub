import { useMemo } from "react";
import type { ReactElement } from "react";

import type { ControlArrangementMidiClip } from "../../../api/client";

const MAX_PREVIEW_NOTES = 360;
const MIN_MIDI_PITCH = 0;
const MAX_MIDI_PITCH = 127;

interface NoteRect {
  readonly key: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly opacity: number;
}

function loopLengthFor(clip: ControlArrangementMidiClip): number {
  return clip.loopLengthTicks !== undefined && clip.loopLengthTicks > 0
    ? clip.loopLengthTicks
    : Math.max(1, clip.lengthTicks);
}

function pitchBounds(notes: ControlArrangementMidiClip["notes"]): {
  readonly min: number;
  readonly max: number;
} {
  if (notes.length === 0) return { min: 60, max: 60 };

  let min = MAX_MIDI_PITCH;
  let max = MIN_MIDI_PITCH;

  for (const note of notes) {
    const pitch = Math.min(
      MAX_MIDI_PITCH,
      Math.max(MIN_MIDI_PITCH, note.pitch),
    );
    if (pitch < min) min = pitch;
    if (pitch > max) max = pitch;
  }

  return { min, max };
}

function previewNotes(clip: ControlArrangementMidiClip): NoteRect[] {
  const length = Math.max(1, clip.lengthTicks);
  const loopLength = loopLengthFor(clip);
  const repeats = Math.min(256, Math.max(1, Math.ceil(length / loopLength)));
  const notes = clip.notes ?? [];
  const bounds = pitchBounds(notes);
  const span = bounds.max - bounds.min;
  const range = Math.max(1, span);
  const height = Math.max(1.2, Math.min(3.4, 14 / Math.max(4, range)));
  const rects: NoteRect[] = [];

  for (let repeat = 0; repeat < repeats; repeat += 1) {
    const offset = repeat * loopLength;

    for (let index = 0; index < notes.length; index += 1) {
      const note = notes[index];

      if (note === undefined) continue;
      if (rects.length >= MAX_PREVIEW_NOTES) return rects;

      const start = Math.max(0, note.startTick + offset);

      if (start >= length) continue;

      const remaining = length - start;
      const duration = Math.max(1, Math.min(note.durationTicks, remaining));
      const normalised = span === 0 ? 0.5 : (note.pitch - bounds.min) / span;
      const position = Math.min(1, Math.max(0, normalised));

      rects.push({
        key: `${note.id}-${repeat}-${index}`,
        x: (start / length) * 100,
        y: 22 - position * 18 - height / 2,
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
  readonly clip: ControlArrangementMidiClip | null;
}): ReactElement {
  const rects = useMemo(
    () => (clip === null ? [] : previewNotes(clip)),
    [clip],
  );
  const noteCount = clip?.notes.length ?? 0;
  const loopLength = clip === null ? 0 : loopLengthFor(clip);

  return (
    <div
      className="relative w-[100%] h-[100%] overflow-hidden arrangement-clip__preview text-[var(--ih-text-bright)] arrangement-clip__preview--midi"
      data-testid="clip-midi-preview"
      data-note-count={noteCount}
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
