export const PPQ_TICKS_PER_QUARTER = 960;
export const MIN_ZOOM = 12;
export const MAX_ZOOM = 256;
export const DEFAULT_ZOOM = 48;
export const ZOOM_STEP = 1.25;
export const MIN_SNAP_TICKS = 1;
export const MAX_SNAP_TICKS = 15360;
export const DEFAULT_BARS = 64;
export const EXTEND_BARS = 16;
export const CLIP_OVERSCAN_PX = 280;
export const MAX_CONTENT_PIXELS = 8_000_000;

export interface TimeSignature {
  readonly numerator: number;
  readonly denominator: number;
}

export interface VisibleTickRange {
  readonly startTick: number;
  readonly endTick: number;
}

export function clampZoom(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_ZOOM;

  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value));
}

export function clampSnapTicks(value: number): number {
  if (!Number.isFinite(value)) return 240;

  return Math.min(MAX_SNAP_TICKS, Math.max(MIN_SNAP_TICKS, Math.round(value)));
}

export function tickToPx(
  tick: number,
  ppq: number,
  pixelsPerQuarter: number,
): number {
  if (ppq <= 0) return 0;

  return (tick / ppq) * pixelsPerQuarter;
}

export function pxToTick(
  px: number,
  ppq: number,
  pixelsPerQuarter: number,
): number {
  if (pixelsPerQuarter <= 0) return 0;

  return (px / pixelsPerQuarter) * ppq;
}

export function beatTicksFor(
  ppq: number,
  timeSignature: TimeSignature,
): number {
  const denominator = Math.max(1, timeSignature.denominator);

  return (ppq * 4) / denominator;
}

export function barTicksFor(ppq: number, timeSignature: TimeSignature): number {
  return (
    beatTicksFor(ppq, timeSignature) * Math.max(1, timeSignature.numerator)
  );
}

export function visibleTickRange(
  scrollLeft: number,
  viewportWidth: number,
  ppq: number,
  pixelsPerQuarter: number,
  overscanPx = CLIP_OVERSCAN_PX,
): VisibleTickRange {
  const startPx = Math.max(0, scrollLeft - overscanPx);
  const endPx = Math.max(0, scrollLeft + viewportWidth + overscanPx);

  return {
    startTick: pxToTick(startPx, ppq, pixelsPerQuarter),
    endTick: pxToTick(endPx, ppq, pixelsPerQuarter),
  };
}

export interface ContentExtentOptions {
  readonly maxClipEndTick: number;
  readonly loopEndTick: number;
  readonly ppq: number;
  readonly zoom: number;
  readonly timeSignature: TimeSignature;
  readonly extraTicks: number;
}

export function contentTicksFor(options: ContentExtentOptions): number {
  const barTicks = barTicksFor(options.ppq, options.timeSignature);
  const minimum = barTicks * DEFAULT_BARS;
  const base = Math.max(
    minimum,
    options.maxClipEndTick + barTicks * 4,
    options.loopEndTick + barTicks * 2,
  );
  const extent = base + options.extraTicks;
  const maxTicks = pxToTick(MAX_CONTENT_PIXELS, options.ppq, options.zoom);

  return Math.max(minimum, Math.min(extent, maxTicks));
}

export function extendTicksFor(
  ppq: number,
  timeSignature: TimeSignature,
  currentExtraTicks: number,
): number {
  return currentExtraTicks + barTicksFor(ppq, timeSignature) * EXTEND_BARS;
}
