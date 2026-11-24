export const FADER_MIN_DB = -60;
export const FADER_MAX_DB = 12;
export const FADER_STEP_DB = 0.5;

export function clampDb(db: number): number {
  if (!Number.isFinite(db)) return 0;

  return Math.min(FADER_MAX_DB, Math.max(FADER_MIN_DB, db));
}

export function gainFromDb(db: number): number {
  const clamped = clampDb(db);

  return clamped <= FADER_MIN_DB ? 0 : 10 ** (clamped / 20);
}

export function formatDb(db: number): string {
  return `${clampDb(db).toFixed(1)} dB`;
}

export function wetPercent(wet: number): number {
  return Math.round(
    Math.min(1, Math.max(0, Number.isFinite(wet) ? wet : 0)) * 100,
  );
}

export function formatStateSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";

  if (bytes < 1024) return `${String(Math.round(bytes))} B`;

  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} kB`;

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
