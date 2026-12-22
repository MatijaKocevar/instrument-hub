import type { SnapSettings } from "./pointer";

export function snapTickToGrid(
  tick: number,
  gridTicks: number,
  enabled: boolean,
): number {
  const safe = Number.isFinite(tick) ? Math.max(0, tick) : 0;

  if (!enabled || !(gridTicks > 0)) return Math.round(safe);

  return Math.max(0, Math.round(safe / gridTicks) * gridTicks);
}

export function snapTickWith(settings: SnapSettings, tick: number): number {
  return snapTickToGrid(tick, settings.ticks, settings.enabled);
}

export function minimumClipTicks(
  currentLength: number,
  settings: SnapSettings,
): number {
  const length = Math.max(1, Math.floor(currentLength));

  if (!settings.enabled || !(settings.ticks > 0)) return 1;

  return Math.max(1, Math.min(length, Math.round(settings.ticks)));
}
