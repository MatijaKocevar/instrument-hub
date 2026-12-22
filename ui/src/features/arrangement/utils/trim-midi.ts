import type {
  ControlArrangementMidiClip,
  ControlArrangementMidiNote,
  ControlArrangementSustainEvent,
} from "../../../api/client";
import type { ArrangementClipPatch } from "../../../api/arrangement";
import type { SnapSettings } from "./pointer";
import { minimumClipTicks, snapTickWith } from "./snap";
import type { ClipTrimEdge } from "./clip-drag";
import type { TrimPlan } from "./trim-types";

function shiftNotes(
  notes: readonly ControlArrangementMidiNote[],
  deltaTicks: number,
  newLength: number,
): ControlArrangementMidiNote[] {
  const shifted: ControlArrangementMidiNote[] = [];

  for (const note of notes) {
    const start = Math.max(0, note.startTick - deltaTicks);
    const end = note.startTick + note.durationTicks - deltaTicks;
    const duration = end - start;

    if (duration < 1 || start >= newLength) continue;

    const clampedDuration = Math.min(duration, newLength - start);

    if (clampedDuration < 1) continue;

    shifted.push({ ...note, startTick: start, durationTicks: clampedDuration });
  }

  return shifted;
}

function shiftSustain(
  events: readonly ControlArrangementSustainEvent[],
  deltaTicks: number,
  newLength: number,
): ControlArrangementSustainEvent[] {
  const shifted: ControlArrangementSustainEvent[] = [];

  for (const event of events) {
    const tick = event.tick - deltaTicks;

    if (tick >= 0 && tick < newLength)
      shifted.push({ tick, value: event.value });
  }

  return shifted;
}

export function trimMidi(
  clip: ControlArrangementMidiClip,
  edge: ClipTrimEdge,
  rawTick: number,
  snap: SnapSettings,
): TrimPlan {
  const oldEnd = clip.startTick + clip.lengthTicks;
  const minTicks = minimumClipTicks(clip.lengthTicks, snap);
  const snapped = Math.round(snapTickWith(snap, rawTick));

  if (edge === "start") {
    const startTick = Math.max(0, Math.min(oldEnd - minTicks, snapped));
    const lengthTicks = Math.max(1, oldEnd - startTick);
    const deltaTicks = startTick - clip.startTick;
    const notes = shiftNotes(clip.notes, deltaTicks, lengthTicks);
    const sustain = shiftSustain(clip.sustain, deltaTicks, lengthTicks);
    const loopLengthTicks =
      clip.loopLengthTicks === undefined
        ? undefined
        : Math.max(1, Math.min(clip.loopLengthTicks, lengthTicks));
    const previewClip: ControlArrangementMidiClip = {
      ...clip,
      startTick,
      lengthTicks,
      notes,
      sustain,
      ...(loopLengthTicks === undefined ? {} : { loopLengthTicks }),
    };
    const patch: ArrangementClipPatch = {
      startTick,
      lengthTicks,
      notes: notes.map((note) => ({ ...note })),
      sustain: sustain.map((event) => ({ ...event })),
      ...(loopLengthTicks === undefined ? {} : { loopLengthTicks }),
    };

    return {
      previewClip,
      patch,
      guideTick: startTick,
      changed: startTick !== clip.startTick,
    };
  }

  const endTick = Math.max(clip.startTick + minTicks, snapped);
  const lengthTicks = Math.max(1, endTick - clip.startTick);
  const notes = clip.notes
    .filter((note) => note.startTick < lengthTicks)
    .map((note) => ({
      ...note,
      durationTicks: Math.min(note.durationTicks, lengthTicks - note.startTick),
    }));
  const sustain = clip.sustain.filter((event) => event.tick < lengthTicks);
  const loopLengthTicks =
    clip.loopLengthTicks === undefined
      ? undefined
      : Math.max(1, Math.min(clip.loopLengthTicks, lengthTicks));
  const previewClip: ControlArrangementMidiClip = {
    ...clip,
    lengthTicks,
    notes,
    sustain,
    ...(loopLengthTicks === undefined ? {} : { loopLengthTicks }),
  };
  const patch: ArrangementClipPatch = {
    lengthTicks,
    ...(loopLengthTicks === undefined ? {} : { loopLengthTicks }),
  };

  return {
    previewClip,
    patch,
    guideTick: clip.startTick + lengthTicks,
    changed: lengthTicks !== clip.lengthTicks,
  };
}
