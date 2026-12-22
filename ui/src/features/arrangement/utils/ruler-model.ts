import {
  barTicksFor,
  beatTicksFor,
  tickToPx,
  type TimeSignature,
  type VisibleTickRange,
} from "./timeline-model";

export interface RulerTick {
  readonly tick: number;
  readonly kind: "bar" | "beat";
  readonly label: string;
  readonly leftPx: number;
}

export function rulerTicksFor(
  range: VisibleTickRange,
  ppq: number,
  pixelsPerQuarter: number,
  timeSignature: TimeSignature,
): RulerTick[] {
  const beatTicks = beatTicksFor(ppq, timeSignature);
  const barTicks = barTicksFor(ppq, timeSignature);
  const firstBar = Math.max(0, Math.floor(range.startTick / barTicks));
  const lastBar = Math.max(firstBar, Math.ceil(range.endTick / barTicks));
  const ticks: RulerTick[] = [];

  for (let bar = firstBar; bar <= lastBar; bar += 1) {
    const barStart = bar * barTicks;

    ticks.push({
      tick: barStart,
      kind: "bar",
      label: String(bar + 1),
      leftPx: tickToPx(barStart, ppq, pixelsPerQuarter),
    });

    for (let beat = 1; beat < timeSignature.numerator; beat += 1) {
      const beatTick = barStart + beat * beatTicks;

      if (beatTick < range.startTick || beatTick > range.endTick) continue;

      ticks.push({
        tick: beatTick,
        kind: "beat",
        label: "",
        leftPx: tickToPx(beatTick, ppq, pixelsPerQuarter),
      });
    }
  }

  return ticks;
}
