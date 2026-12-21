import {
  barTicksFor,
  beatTicksFor,
  type TimeSignature,
} from "../timelineModel";

export function formatBarBeat(
  tick: number,
  ppq: number,
  timeSignature: TimeSignature,
): string {
  const safe = Math.max(0, Math.round(tick));
  const barTicks = Math.max(1, Math.round(barTicksFor(ppq, timeSignature)));
  const beatTicks = Math.max(1, Math.round(beatTicksFor(ppq, timeSignature)));
  const bar = Math.floor(safe / barTicks) + 1;
  const inBar = safe % barTicks;
  const beat = Math.floor(inBar / beatTicks) + 1;
  const sixteenthTicks = Math.max(1, Math.round(ppq / 4));
  const inBeat = inBar % beatTicks;
  const sixteenth = Math.floor(inBeat / sixteenthTicks) + 1;

  return `${String(bar)}.${String(beat)}.${String(Math.min(16, sixteenth))}`;
}

export function formatTickLength(
  ticks: number,
  ppq: number,
  timeSignature: TimeSignature,
): string {
  const safe = Math.max(0, Math.round(ticks));
  const barTicks = Math.max(1, Math.round(barTicksFor(ppq, timeSignature)));
  const beatTicks = Math.max(1, Math.round(beatTicksFor(ppq, timeSignature)));
  const bars = Math.floor(safe / barTicks);
  const remainingBars = safe - bars * barTicks;
  const beats = Math.floor(remainingBars / beatTicks);
  const leftoverTicks = remainingBars - beats * beatTicks;
  const parts: string[] = [];

  if (bars > 0) parts.push(`${String(bars)} ${bars === 1 ? "bar" : "bars"}`);

  if (beats > 0)
    parts.push(`${String(beats)} ${beats === 1 ? "beat" : "beats"}`);

  if (leftoverTicks > 0) parts.push(`${String(leftoverTicks)} ticks`);

  return parts.length > 0 ? parts.join(" + ") : "0 ticks";
}
