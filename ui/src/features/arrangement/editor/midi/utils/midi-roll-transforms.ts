import type { ControlArrangementMidiNote } from "../../../../../api/client";
import { snapTickToGrid } from "../../../utils/snap";
import { clampPitch } from "./midi-roll-geometry";

export function moveNotes(
  notes: readonly ControlArrangementMidiNote[],
  selectedIds: readonly string[],
  primaryId: string,
  rawDeltaTicks: number,
  deltaPitch: number,
  snapEnabled: boolean,
  snapTicks: number,
  lengthTicks: number,
): readonly ControlArrangementMidiNote[] {
  const selected = new Set(selectedIds);
  const affected = notes.filter((note) => selected.has(note.id));

  if (affected.length === 0) return notes;

  const primary = affected.find((note) => note.id === primaryId) ?? affected[0];

  if (primary === undefined) return notes;

  const rawStart = primary.startTick + rawDeltaTicks;
  const targetStart = snapEnabled
    ? snapTickToGrid(rawStart, snapTicks, true)
    : Math.round(rawStart);
  const minStart = Math.min(...affected.map((note) => note.startTick));
  const maxEnd = Math.max(
    ...affected.map((note) => note.startTick + note.durationTicks),
  );
  const deltaTicks = Math.min(
    Math.max(targetStart - primary.startTick, -minStart),
    lengthTicks - maxEnd,
  );
  const minPitch = Math.min(...affected.map((note) => note.pitch));
  const maxPitch = Math.max(...affected.map((note) => note.pitch));
  const pitchDelta = Math.min(
    Math.max(Math.round(deltaPitch), -minPitch),
    127 - maxPitch,
  );

  if (deltaTicks === 0 && pitchDelta === 0) return notes;

  return notes.map((note) =>
    selected.has(note.id)
      ? {
          ...note,
          startTick: note.startTick + deltaTicks,
          pitch: clampPitch(note.pitch + pitchDelta),
        }
      : note,
  );
}

export function resizeNote(
  notes: readonly ControlArrangementMidiNote[],
  noteId: string,
  rawEndTick: number,
  snapEnabled: boolean,
  snapTicks: number,
  lengthTicks: number,
): readonly ControlArrangementMidiNote[] {
  const target = notes.find((note) => note.id === noteId);

  if (target === undefined) return notes;

  const length = Math.max(1, Math.round(lengthTicks));
  const start = target.startTick;
  let end = Math.round(rawEndTick);

  if (snapEnabled && snapTicks > 0) {
    const snapped = Math.round(end / snapTicks) * snapTicks;

    end =
      snapped > start
        ? snapped
        : Math.ceil((start + 1) / snapTicks) * snapTicks;
  } else {
    end = Math.max(start + 1, end);
  }

  end = Math.min(length, Math.max(start + 1, end));
  const durationTicks = Math.max(1, end - start);

  if (durationTicks === target.durationTicks) return notes;

  return notes.map((note) =>
    note.id === noteId ? { ...note, durationTicks } : note,
  );
}

export function setNoteVelocity(
  notes: readonly ControlArrangementMidiNote[],
  noteIds: readonly string[],
  velocity: number,
): readonly ControlArrangementMidiNote[] {
  const selected = new Set(noteIds);
  const clamped = Math.min(127, Math.max(1, Math.round(velocity)));
  let changed = false;

  const next = notes.map((note) => {
    if (!selected.has(note.id) || note.velocity === clamped) return note;

    changed = true;

    return { ...note, velocity: clamped };
  });

  return changed ? next : notes;
}
