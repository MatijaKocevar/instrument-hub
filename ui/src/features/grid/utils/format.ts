export function pad2(value: number): string {
  return value.toString().padStart(2, "0");
}

export function clampPan(pan: number): number {
  if (!Number.isFinite(pan)) return 0;

  return Math.min(1, Math.max(-1, pan));
}

export function formatPan(pan: number): string {
  const clamped = clampPan(pan);

  if (Math.abs(clamped) < 0.005) return "C";

  return `${clamped < 0 ? "L" : "R"} ${String(Math.round(Math.abs(clamped) * 100))}`;
}
