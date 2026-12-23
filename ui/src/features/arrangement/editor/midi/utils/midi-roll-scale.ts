export type ScaleModeId =
  | "major"
  | "minor"
  | "dorian"
  | "phrygian"
  | "lydian"
  | "mixolydian"
  | "locrian"
  | "harmonic-minor"
  | "pentatonic-major"
  | "pentatonic-minor"
  | "blues";

export interface ScaleRootOption {
  readonly pitchClass: number;
  readonly label: string;
}

export interface ScaleModeOption {
  readonly id: ScaleModeId;
  readonly label: string;
}

export const SCALE_ROOT_OPTIONS: readonly ScaleRootOption[] = [
  { pitchClass: 0, label: "C" },
  { pitchClass: 1, label: "C#" },
  { pitchClass: 2, label: "D" },
  { pitchClass: 3, label: "D#" },
  { pitchClass: 4, label: "E" },
  { pitchClass: 5, label: "F" },
  { pitchClass: 6, label: "F#" },
  { pitchClass: 7, label: "G" },
  { pitchClass: 8, label: "G#" },
  { pitchClass: 9, label: "A" },
  { pitchClass: 10, label: "A#" },
  { pitchClass: 11, label: "B" },
];

export const SCALE_MODES: readonly ScaleModeOption[] = [
  { id: "major", label: "Major" },
  { id: "minor", label: "Minor" },
  { id: "dorian", label: "Dorian" },
  { id: "phrygian", label: "Phrygian" },
  { id: "lydian", label: "Lydian" },
  { id: "mixolydian", label: "Mixolydian" },
  { id: "locrian", label: "Locrian" },
  { id: "harmonic-minor", label: "Harmonic Minor" },
  { id: "pentatonic-major", label: "Pentatonic Major" },
  { id: "pentatonic-minor", label: "Pentatonic Minor" },
  { id: "blues", label: "Blues" },
];

const SCALE_INTERVALS: Readonly<Record<ScaleModeId, ReadonlySet<number>>> = {
  major: new Set([0, 2, 4, 5, 7, 9, 11]),
  minor: new Set([0, 2, 3, 5, 7, 8, 10]),
  dorian: new Set([0, 2, 3, 5, 7, 9, 10]),
  phrygian: new Set([0, 1, 3, 5, 7, 8, 10]),
  lydian: new Set([0, 2, 4, 6, 7, 9, 11]),
  mixolydian: new Set([0, 2, 4, 5, 7, 9, 10]),
  locrian: new Set([0, 1, 3, 5, 6, 8, 10]),
  "harmonic-minor": new Set([0, 2, 3, 5, 7, 8, 11]),
  "pentatonic-major": new Set([0, 2, 4, 7, 9]),
  "pentatonic-minor": new Set([0, 3, 5, 7, 10]),
  blues: new Set([0, 3, 5, 6, 7, 10]),
};

const SCALE_MODE_IDS: ReadonlySet<string> = new Set(
  SCALE_MODES.map((mode) => mode.id),
);

export function normalizeScaleRoot(root: number): number {
  if (!Number.isFinite(root)) return 0;

  return ((Math.round(root) % 12) + 12) % 12;
}

export function isScaleRoot(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= 11
  );
}

export function isScaleModeId(value: unknown): value is ScaleModeId {
  return typeof value === "string" && SCALE_MODE_IDS.has(value);
}

export function scaleRootLabel(root: number): string {
  const pitchClass = normalizeScaleRoot(root);

  return (
    SCALE_ROOT_OPTIONS.find((option) => option.pitchClass === pitchClass)
      ?.label ?? "C"
  );
}

export function scaleModeLabel(mode: ScaleModeId): string {
  return SCALE_MODES.find((option) => option.id === mode)?.label ?? mode;
}

export function isPitchInScale(
  pitch: number,
  root: number,
  mode: ScaleModeId,
): boolean {
  const intervals = SCALE_INTERVALS[mode];

  if (intervals === undefined) return true;

  const pitchClass = ((Math.round(pitch) % 12) + 12) % 12;
  const relative = (((pitchClass - normalizeScaleRoot(root)) % 12) + 12) % 12;

  return intervals.has(relative);
}
