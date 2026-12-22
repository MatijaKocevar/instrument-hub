import type { ControlArrangementMidiNote } from "../../../../../api/client";
import { clampPitch } from "./midi-roll-geometry";

export interface NewNoteFields {
  readonly id: string;
  readonly startTick: number;
  readonly durationTicks: number;
  readonly pitch: number;
  readonly velocity?: number;
  readonly channel?: number;
}

let noteSequence = 0;

export function nextNoteId(): string {
  noteSequence += 1;

  return `note-pr-${Date.now().toString(36)}-${String(noteSequence)}`;
}

export function clampNoteToBounds(
  note: ControlArrangementMidiNote,
  lengthTicks: number,
): ControlArrangementMidiNote {
  const length = Math.max(1, Math.round(lengthTicks));
  const duration = Math.min(
    length,
    Math.max(1, Math.round(note.durationTicks)),
  );
  const startTick = Math.min(
    length - duration,
    Math.max(0, Math.round(note.startTick)),
  );

  return {
    ...note,
    startTick,
    durationTicks: duration,
    pitch: clampPitch(note.pitch),
    velocity: Math.min(127, Math.max(1, Math.round(note.velocity))),
    channel: Math.min(16, Math.max(1, Math.round(note.channel))),
  };
}

export function createNote(
  fields: NewNoteFields,
  lengthTicks: number,
): ControlArrangementMidiNote {
  return clampNoteToBounds(
    {
      id: fields.id,
      startTick: fields.startTick,
      durationTicks: fields.durationTicks,
      pitch: fields.pitch,
      velocity: fields.velocity ?? 100,
      channel: fields.channel ?? 1,
    },
    lengthTicks,
  );
}

export function notesSignature(
  notes: readonly ControlArrangementMidiNote[],
): string {
  return notes
    .map(
      (note) =>
        `${note.id}:${String(note.startTick)}:${String(note.durationTicks)}:${String(note.pitch)}:${String(note.velocity)}:${String(note.channel)}`,
    )
    .join("|");
}

export function notesEqual(
  left: readonly ControlArrangementMidiNote[],
  right: readonly ControlArrangementMidiNote[],
): boolean {
  if (left.length !== right.length) return false;

  return left.every((note, index) => {
    const other = right[index];

    return (
      other !== undefined &&
      note.id === other.id &&
      note.startTick === other.startTick &&
      note.durationTicks === other.durationTicks &&
      note.pitch === other.pitch &&
      note.velocity === other.velocity &&
      note.channel === other.channel
    );
  });
}

export function duplicateNotes(
  notes: readonly ControlArrangementMidiNote[],
  selectedIds: readonly string[],
  shiftTicks: number,
  lengthTicks: number,
  makeId: () => string,
): {
  readonly notes: readonly ControlArrangementMidiNote[];
  readonly copies: readonly ControlArrangementMidiNote[];
  readonly sourceIds: readonly string[];
} {
  const selected = new Set(selectedIds);
  const copies: ControlArrangementMidiNote[] = [];
  const sourceIds: string[] = [];

  for (const note of notes) {
    if (!selected.has(note.id)) continue;

    const startTick = Math.min(
      Math.max(0, lengthTicks - note.durationTicks),
      Math.max(0, note.startTick + shiftTicks),
    );

    copies.push({ ...note, id: makeId(), startTick });
    sourceIds.push(note.id);
  }

  if (copies.length === 0) return { notes, copies: [], sourceIds: [] };

  return { notes: [...notes, ...copies], copies, sourceIds };
}
