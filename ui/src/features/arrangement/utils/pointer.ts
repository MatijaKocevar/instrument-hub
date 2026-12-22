export interface SnapSettings {
  readonly enabled: boolean;
  readonly ticks: number;
}

export function pointerTickFromContent(
  clientX: number,
  contentLeft: number,
  ppq: number,
  pixelsPerQuarter: number,
): number {
  if (ppq <= 0 || pixelsPerQuarter <= 0) return 0;

  const px = Math.max(0, clientX - contentLeft);

  return Math.max(0, Math.round((px / pixelsPerQuarter) * ppq));
}

export function pointerDeltaTicks(
  deltaPx: number,
  ppq: number,
  pixelsPerQuarter: number,
): number {
  if (ppq <= 0 || pixelsPerQuarter <= 0) return 0;

  return (deltaPx / pixelsPerQuarter) * ppq;
}

export function laneIndexAtY(
  clientY: number,
  lanesTop: number,
  laneHeight: number,
  laneCount: number,
): number | null {
  if (laneHeight <= 0 || laneCount <= 0) return null;

  const index = Math.floor((clientY - lanesTop) / laneHeight);

  if (index < 0 || index >= laneCount) return null;

  return index;
}
