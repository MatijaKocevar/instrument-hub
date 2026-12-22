import type { ControlTransport } from "../../../../api/client";
import {
  barTicksFor,
  beatTicksFor,
  type TimeSignature,
} from "../../utils/timeline-model";

export const MIN_BPM = 20;
export const MAX_BPM = 300;

export const TEMPO_LOCKED_MESSAGE =
  "Tempo locked: this arrangement contains audio clips recorded at a fixed tempo. Delete audio clips to change BPM.";

export interface PositionLabel {
  readonly bar: number;
  readonly beat: number;
  readonly sixteenth: number;
  readonly label: string;
}

export interface LoopRange {
  readonly startTick: number;
  readonly endTick: number;
}

export function clampBpm(value: number): number {
  return Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(value * 10) / 10));
}

export function formatBpm(value: number): string {
  const rounded = Math.round(value * 10) / 10;

  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

export function parseBpm(text: string): number | null {
  const trimmed = text.trim();

  if (trimmed.length === 0) return null;

  const parsed = Number(trimmed);

  return Number.isFinite(parsed) ? clampBpm(parsed) : null;
}

export function positionAtTick(
  tick: number,
  ppq: number,
  timeSignature: TimeSignature,
): PositionLabel {
  const safeTick = Math.max(0, tick);
  const barTicks = barTicksFor(ppq, timeSignature);
  const beatTicks = beatTicksFor(ppq, timeSignature);
  const inBar = ((safeTick % barTicks) + barTicks) % barTicks;
  const bar = Math.floor(safeTick / barTicks + 1.0e-9) + 1;
  const beat = Math.floor(inBar / beatTicks + 1.0e-9) + 1;
  const inBeat = ((inBar % beatTicks) + beatTicks) % beatTicks;
  const sixteenthTicks = Math.max(1, ppq / 4);
  const maxSixteenth = Math.max(1, Math.round(beatTicks / sixteenthTicks));
  let sixteenth = Math.floor(inBeat / sixteenthTicks + 1.0e-9) + 1;

  if (sixteenth > maxSixteenth) sixteenth = maxSixteenth;

  return {
    bar,
    beat,
    sixteenth,
    label: `${String(bar)}.${String(beat)}.${String(sixteenth)}`,
  };
}

export function formatTickLength(
  ticks: number,
  ppq: number,
  timeSignature: TimeSignature,
): string {
  if (ticks <= 0) return "0 bars";

  const barTicks = barTicksFor(ppq, timeSignature);
  const beatTicks = beatTicksFor(ppq, timeSignature);
  const bars = Math.floor(ticks / barTicks + 1.0e-9);
  const remainder = ticks - bars * barTicks;
  const beats = remainder / beatTicks;
  const parts: string[] = [];

  if (bars > 0) parts.push(`${String(bars)} ${bars === 1 ? "bar" : "bars"}`);

  if (remainder > 0.5) {
    const rounded = Math.round(beats);

    if (Math.abs(beats - rounded) < 0.01)
      parts.push(`${String(rounded)} ${rounded === 1 ? "beat" : "beats"}`);
    else parts.push(`${beats.toFixed(1)} beats`);
  }

  return parts.length > 0 ? parts.join(" + ") : "0 bars";
}

export function formatLoopSummary(
  loop: ControlTransport["loop"] | null | undefined,
  ppq: number,
  timeSignature: TimeSignature,
): string {
  if (loop === null || loop === undefined || loop.endTick <= loop.startTick)
    return "Loop —";

  const start = positionAtTick(loop.startTick, ppq, timeSignature);
  const end = positionAtTick(loop.endTick, ppq, timeSignature);
  const length = formatTickLength(
    loop.endTick - loop.startTick,
    ppq,
    timeSignature,
  );

  return `Loop ${String(start.bar)}.${String(start.beat)} – ${String(end.bar)}.${String(end.beat)} · ${length}`;
}

export function snapTick(tick: number, step: number, enabled: boolean): number {
  const safe = Number.isFinite(tick) ? Math.max(0, tick) : 0;

  if (!enabled || !(step > 0)) return Math.round(safe);

  return Math.max(0, Math.round(safe / step) * step);
}

export function resizeLoopRange(
  origin: LoopRange,
  edge: "start" | "end",
  deltaTicks: number,
  snapStep: number,
  snapEnabled: boolean,
): LoopRange {
  const minimum = snapEnabled && snapStep > 0 ? snapStep : 1;

  if (edge === "start") {
    const next = snapTick(origin.startTick + deltaTicks, snapStep, snapEnabled);
    const clamped = Math.max(
      0,
      Math.min(Math.round(next), origin.endTick - minimum),
    );

    return { startTick: clamped, endTick: origin.endTick };
  }

  const next = snapTick(origin.endTick + deltaTicks, snapStep, snapEnabled);
  const clamped = Math.max(origin.startTick + minimum, Math.round(next));

  return { startTick: origin.startTick, endTick: clamped };
}

export function moveLoopRange(
  origin: LoopRange,
  deltaTicks: number,
  snapStep: number,
  snapEnabled: boolean,
): LoopRange {
  const length = Math.max(1, origin.endTick - origin.startTick);
  const next = snapTick(origin.startTick + deltaTicks, snapStep, snapEnabled);
  const start = Math.max(0, Math.round(next));

  return { startTick: start, endTick: start + length };
}
