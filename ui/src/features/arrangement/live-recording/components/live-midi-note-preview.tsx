import { useMemo } from "react";
import type { ReactElement } from "react";

import type { LiveRecordingTrack } from "../../../../state/types/live-recording";

const MAX_PREVIEW_NOTES = 360;

interface NoteRect {
  readonly key: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly opacity: number;
}

function previewRects(
  track: LiveRecordingTrack,
  lengthTicks: number,
): NoteRect[] {
  const notes = track.noteIds
    .map((id) => track.notes[id])
    .filter((note): note is NonNullable<typeof note> => note !== undefined);

  if (notes.length === 0) return [];

  let minPitch = 127;
  let maxPitch = 0;

  for (const note of notes) {
    const pitch = Math.min(127, Math.max(0, note.pitch));
    if (pitch < minPitch) minPitch = pitch;
    if (pitch > maxPitch) maxPitch = pitch;
  }

  const span = maxPitch - minPitch;
  const range = Math.max(1, span);
  const height = Math.max(1.2, Math.min(3.4, 14 / Math.max(4, range)));
  const length = Math.max(1, lengthTicks);
  const rects: NoteRect[] = [];

  for (let index = 0; index < notes.length; index += 1) {
    if (rects.length >= MAX_PREVIEW_NOTES) break;

    const note = notes[index];

    if (note === undefined) continue;

    const start = Math.max(0, note.startTick);

    if (start >= length) continue;

    const duration = Math.max(1, Math.min(note.durationTicks, length - start));
    const normalised = span === 0 ? 0.5 : (note.pitch - minPitch) / span;
    const position = Math.min(1, Math.max(0, normalised));

    rects.push({
      key: note.id,
      x: (start / length) * 100,
      y: 22 - position * 18 - height / 2,
      width: Math.max(0.5, (duration / length) * 100),
      height,
      opacity: 0.45 + (Math.min(127, Math.max(1, note.velocity)) / 127) * 0.55,
    });
  }

  return rects;
}

export function LiveMidiNotePreview({
  track,
  lengthTicks,
}: {
  readonly track: LiveRecordingTrack;
  readonly lengthTicks: number;
}): ReactElement {
  const rects = useMemo(
    () => previewRects(track, lengthTicks),
    [lengthTicks, track],
  );
  const count = track.noteIds.length;

  return (
    <div
      className="relative w-[100%] h-[100%] overflow-hidden arrangement-clip__preview text-[var(--ih-text-bright)] arrangement-clip__preview--midi"
      data-testid="clip-midi-preview"
      data-note-count={count}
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
