import {
  barTicksFor,
  beatTicksFor,
  tickToPx,
  type TimeSignature,
} from "../../../utils/timeline-model";

export interface AudioRulerTick {
  readonly tick: number;
  readonly kind: "bar" | "beat";
  readonly label: string;
}

export interface AudioGridMetrics {
  readonly barPx: number;
  readonly beatPx: number;
  readonly gridPx: number;
  readonly barOffsetPx: number;
  readonly beatOffsetPx: number;
  readonly gridOffsetPx: number;
  readonly showGrid: boolean;
}

const MAX_RULER_TICKS = 1200;

function offsetTicks(absoluteStart: number, step: number): number {
  if (step <= 0) return 0;

  return (step - (absoluteStart % step)) % step || 0;
}

export function audioRulerTicksFor(
  clipStartTick: number,
  lengthTicks: number,
  ppq: number,
  timeSignature: TimeSignature,
): AudioRulerTick[] {
  const barTicks = Math.max(1, Math.round(barTicksFor(ppq, timeSignature)));
  const beatTicks = Math.max(1, Math.round(beatTicksFor(ppq, timeSignature)));
  const ticks: AudioRulerTick[] = [];
  const absoluteEnd = clipStartTick + Math.max(1, lengthTicks);
  const firstBeat = clipStartTick + offsetTicks(clipStartTick, beatTicks);
  const firstBar = clipStartTick + offsetTicks(clipStartTick, barTicks);

  ticks.push({
    tick: 0,
    kind: "beat",
    label: `bar ${String(Math.floor(clipStartTick / barTicks) + 1)}`,
  });

  for (
    let absolute = firstBeat;
    absolute < absoluteEnd;
    absolute += beatTicks
  ) {
    if (ticks.length >= MAX_RULER_TICKS) break;

    const tick = absolute - clipStartTick;

    if (tick <= 0) continue;

    const isBar = absolute % barTicks === 0;

    if (isBar) {
      if (absolute < firstBar) continue;

      ticks.push({
        tick,
        kind: "bar",
        label: String(Math.floor(absolute / barTicks) + 1),
      });
    } else {
      ticks.push({ tick, kind: "beat", label: "" });
    }
  }

  return ticks;
}

export function audioGridMetricsFor(
  clipStartTick: number,
  ppq: number,
  pixelsPerQuarter: number,
  timeSignature: TimeSignature,
  snapEnabled: boolean,
  snapTicks: number,
): AudioGridMetrics {
  const barTicks = Math.max(1, Math.round(barTicksFor(ppq, timeSignature)));
  const beatTicks = Math.max(1, Math.round(beatTicksFor(ppq, timeSignature)));
  const barPx = Math.max(1, tickToPx(barTicks, ppq, pixelsPerQuarter));
  const beatPx = Math.max(1, tickToPx(beatTicks, ppq, pixelsPerQuarter));
  const safeSnap = snapEnabled && snapTicks > 0 ? Math.round(snapTicks) : 0;
  const gridPx = safeSnap > 0 ? tickToPx(safeSnap, ppq, pixelsPerQuarter) : 0;

  return {
    barPx,
    beatPx,
    gridPx,
    barOffsetPx: tickToPx(
      offsetTicks(clipStartTick, barTicks),
      ppq,
      pixelsPerQuarter,
    ),
    beatOffsetPx: tickToPx(
      offsetTicks(clipStartTick, beatTicks),
      ppq,
      pixelsPerQuarter,
    ),
    gridOffsetPx:
      safeSnap > 0
        ? tickToPx(offsetTicks(clipStartTick, safeSnap), ppq, pixelsPerQuarter)
        : 0,
    showGrid: safeSnap > 0 && gridPx >= 5,
  };
}

export function snapSyncLabel(
  snapEnabled: boolean,
  snapTicks: number,
  ppq: number,
): string {
  if (!snapEnabled) return "snap off";

  const candidates: readonly [string, number][] = [
    ["1/4", ppq],
    ["1/8", ppq / 2],
    ["1/16", ppq / 4],
    ["1/32", ppq / 8],
  ];
  const match = candidates.find(
    ([, ticks]) => Math.abs(Math.round(ticks) - snapTicks) < 1,
  );

  return `snap ${match?.[0] ?? `${String(snapTicks)} ticks`} synced`;
}
