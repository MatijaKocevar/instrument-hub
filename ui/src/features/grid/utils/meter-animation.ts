export function approachMeterPercent(
  current: number,
  target: number,
  deltaMs: number,
  attackMs: number,
  releaseMs: number,
): number {
  const difference = target - current;

  if (Math.abs(difference) < 0.005) return target;

  const timeConstant = difference > 0 ? attackMs : releaseMs;
  const alpha = 1 - Math.exp(-Math.max(0, deltaMs) / Math.max(1, timeConstant));
  const next = current + difference * alpha;

  return Math.abs(target - next) < 0.02 ? target : next;
}
