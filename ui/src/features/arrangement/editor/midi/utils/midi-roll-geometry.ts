import type { ControlArrangementMidiClip } from "../../../../../api/client";

export function loopLengthOf(
  clip: Pick<ControlArrangementMidiClip, "loopLengthTicks">,
): number | undefined {
  const value = clip.loopLengthTicks as number | null | undefined;

  return typeof value === "number" && value > 0 ? value : undefined;
}

export const MIDI_ROLL_PITCH_MIN = 0;
export const MIDI_ROLL_PITCH_MAX = 127;
export const MIDI_ROLL_ROW_HEIGHT = 12;
export const MIDI_ROLL_PITCH_COUNT =
  MIDI_ROLL_PITCH_MAX - MIDI_ROLL_PITCH_MIN + 1;
export const MIDI_ROLL_GRID_HEIGHT =
  MIDI_ROLL_PITCH_COUNT * MIDI_ROLL_ROW_HEIGHT;

export const MIDI_ROLL_PITCHES = Array.from(
  { length: MIDI_ROLL_PITCH_COUNT },
  (_, index) => MIDI_ROLL_PITCH_MAX - index,
);

const NOTE_NAMES = [
  "C",
  "C#",
  "D",
  "D#",
  "E",
  "F",
  "F#",
  "G",
  "G#",
  "A",
  "A#",
  "B",
];

const BLACK_KEY_CLASSES = new Set([1, 3, 6, 8, 10]);

export interface QuantizeOption {
  readonly label: string;
  readonly ticks: number;
}

export function clampPitch(pitch: number): number {
  return Math.min(
    MIDI_ROLL_PITCH_MAX,
    Math.max(MIDI_ROLL_PITCH_MIN, Math.round(pitch)),
  );
}

export function isBlackKey(pitch: number): boolean {
  return BLACK_KEY_CLASSES.has(((pitch % 12) + 12) % 12);
}

export function noteName(pitch: number): string {
  const safe = clampPitch(pitch);
  const octave = Math.floor(safe / 12) - 1;

  return `${NOTE_NAMES[((safe % 12) + 12) % 12]}${String(octave)}`;
}

export function pitchToRow(pitch: number): number {
  return MIDI_ROLL_PITCH_MAX - clampPitch(pitch);
}

export function pitchToY(pitch: number): number {
  return pitchToRow(pitch) * MIDI_ROLL_ROW_HEIGHT;
}

export function yToPitch(y: number): number {
  if (!Number.isFinite(y)) return 60;

  const row = Math.floor(y / MIDI_ROLL_ROW_HEIGHT);

  return clampPitch(MIDI_ROLL_PITCH_MAX - row);
}

export function tickToX(
  tick: number,
  ppq: number,
  pixelsPerQuarter: number,
): number {
  if (ppq <= 0) return 0;

  return (Math.max(0, tick) / ppq) * pixelsPerQuarter;
}

export function xToTick(
  x: number,
  ppq: number,
  pixelsPerQuarter: number,
): number {
  if (pixelsPerQuarter <= 0) return 0;

  return (Math.max(0, x) / pixelsPerQuarter) * ppq;
}

export function centerScrollTopForPitch(
  pitch: number,
  viewportHeight: number,
): number {
  const y = pitchToY(pitch) + MIDI_ROLL_ROW_HEIGHT / 2;

  return Math.max(0, Math.round(y - viewportHeight / 2));
}

export function centerPitchForNotes(
  pitches: readonly number[],
  fallback = 60,
): number {
  if (pitches.length === 0) return fallback;

  const sum = pitches.reduce((total, pitch) => total + pitch, 0);

  return clampPitch(sum / pitches.length);
}

export function defaultNoteLength(
  snapEnabled: boolean,
  snapTicks: number,
  ppq: number,
): number {
  if (snapEnabled && snapTicks > 0) return Math.max(1, Math.round(snapTicks));

  return Math.max(1, Math.round(ppq / 4));
}

export function velocityFromPointer(
  clientY: number,
  laneTop: number,
  laneHeight: number,
): number {
  if (laneHeight <= 0) return 1;

  const ratio = 1 - (clientY - laneTop) / laneHeight;

  return Math.min(127, Math.max(1, Math.round(ratio * 127)));
}

export function quantizeOptionsFor(ppq: number): QuantizeOption[] {
  return [
    { label: "1/4", ticks: Math.max(1, Math.round(ppq)) },
    { label: "1/8", ticks: Math.max(1, Math.round(ppq / 2)) },
    { label: "1/16", ticks: Math.max(1, Math.round(ppq / 4)) },
    { label: "1/32", ticks: Math.max(1, Math.round(ppq / 8)) },
  ];
}
