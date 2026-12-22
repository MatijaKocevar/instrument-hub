import type {
  ControlArrangementAudioClip,
  ControlWaveformPeak,
} from "../../../api/client";

export type PeakState = "ready" | "empty" | "corrupt" | "missing";

export interface PeakSanitization {
  readonly state: PeakState;
  readonly peaks: readonly ControlWaveformPeak[];
  readonly error: string | null;
  readonly maxAbs: number;
}

export interface WaveformColumn {
  readonly x: number;
  readonly width: number;
  readonly min: number;
  readonly max: number;
  readonly fade: number;
}

export interface BuildWaveformOptions {
  readonly peaks: readonly ControlWaveformPeak[];
  readonly peakBucketFrames: number;
  readonly assetLengthSamples: number;
  readonly clip: Pick<
    ControlArrangementAudioClip,
    | "sourceOffsetSamples"
    | "lengthSamples"
    | "lengthTicks"
    | "fadeInTicks"
    | "fadeOutTicks"
  >;
  readonly referenceMax: number;
  readonly contentWidthPx: number;
  readonly startPx: number;
  readonly endPx: number;
  readonly columnWidthPx: number;
}

export function sanitizePeaks(
  raw: readonly ControlWaveformPeak[] | undefined,
): PeakSanitization {
  if (raw === undefined)
    return { state: "missing", peaks: [], error: null, maxAbs: 0 };

  if (!Array.isArray(raw) || raw.length === 0)
    return {
      state: "empty",
      peaks: [],
      error: "No waveform peaks are available for this audio clip.",
      maxAbs: 0,
    };

  const peaks: ControlWaveformPeak[] = [];
  let maxAbs = 0;

  for (const peak of raw) {
    if (
      peak === null ||
      typeof peak !== "object" ||
      typeof peak.min !== "number" ||
      typeof peak.max !== "number" ||
      !Number.isFinite(peak.min) ||
      !Number.isFinite(peak.max) ||
      peak.min > peak.max
    )
      return {
        state: "corrupt",
        peaks: [],
        error: "Waveform peaks are corrupt and cannot be displayed.",
        maxAbs: 0,
      };

    maxAbs = Math.max(maxAbs, Math.abs(peak.min), Math.abs(peak.max));
    peaks.push({ min: peak.min, max: peak.max });
  }

  return { state: "ready", peaks, error: null, maxAbs };
}

export function channelLabel(channels: number | undefined): string {
  if (channels === 1) return "Mono · 1 ch";

  if (channels === 2) return "Stereo · 2 ch (combined peaks)";

  if (typeof channels === "number" && channels > 2)
    return `${String(channels)} channels`;

  return "Channel count unknown";
}

export function gainFactorForDb(gainDb: number): number {
  const clamped = Math.min(
    24,
    Math.max(-60, Number.isFinite(gainDb) ? gainDb : 0),
  );

  return Math.pow(10, clamped / 20);
}

export function fadeFactorAtTick(
  relativeTick: number,
  lengthTicks: number,
  fadeInTicks: number,
  fadeOutTicks: number,
): number {
  const length = Math.max(1, lengthTicks);
  const tick = Math.min(length, Math.max(0, relativeTick));
  let factor = 1;

  if (fadeInTicks > 0 && tick < fadeInTicks)
    factor = Math.min(factor, tick / fadeInTicks);

  if (fadeOutTicks > 0 && tick > length - fadeOutTicks)
    factor = Math.min(factor, (length - tick) / fadeOutTicks);

  return Math.min(1, Math.max(0, factor));
}

function clamp(value: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, value));
}

function peakIndexForSample(
  sample: number,
  peaksLength: number,
  assetLengthSamples: number,
  peakBucketFrames: number,
): number {
  const safeSample = Math.max(0, sample);
  const raw =
    peakBucketFrames > 0
      ? Math.floor(safeSample / peakBucketFrames)
      : Math.floor(
          (safeSample / Math.max(1, assetLengthSamples)) * peaksLength,
        );

  return clamp(raw, 0, Math.max(0, peaksLength - 1));
}

export function buildWaveformColumns({
  peaks,
  peakBucketFrames,
  assetLengthSamples,
  clip,
  referenceMax,
  contentWidthPx,
  startPx,
  endPx,
  columnWidthPx,
}: BuildWaveformOptions): WaveformColumn[] {
  if (peaks.length === 0) return [];

  const safeWidth = Math.max(1, contentWidthPx);
  const start = clamp(startPx, 0, safeWidth);
  const end = clamp(endPx, start, safeWidth);
  const columnWidth = Math.max(1, columnWidthPx);
  const sourceStart = Math.max(0, clip.sourceOffsetSamples);
  const sourceLength = Math.max(1, clip.lengthSamples);
  const assetLength =
    assetLengthSamples > 0 ? assetLengthSamples : sourceStart + sourceLength;
  const lengthTicks = Math.max(1, clip.lengthTicks);
  const scale = Math.max(0.02, referenceMax);
  const firstX = Math.floor(start / columnWidth) * columnWidth;
  const columns: WaveformColumn[] = [];

  for (let x = firstX; x < end; x += columnWidth) {
    const width = Math.min(columnWidth, safeWidth - x);
    const fractionStart = clamp(x / safeWidth, 0, 1);
    const fractionEnd = clamp((x + width) / safeWidth, 0, 1);
    const fractionMid = (fractionStart + fractionEnd) / 2;
    const sampleStart = sourceStart + fractionStart * sourceLength;
    const sampleEnd = sourceStart + fractionEnd * sourceLength;
    const firstIndex = peakIndexForSample(
      sampleStart,
      peaks.length,
      assetLength,
      peakBucketFrames,
    );
    const lastIndex = Math.max(
      firstIndex,
      peakIndexForSample(
        Math.max(sampleStart, sampleEnd - 0.001),
        peaks.length,
        assetLength,
        peakBucketFrames,
      ),
    );
    let min = Infinity;
    let max = -Infinity;

    for (let index = firstIndex; index <= lastIndex; index += 1) {
      const peak = peaks[index];

      if (peak === undefined) continue;

      min = Math.min(min, peak.min);
      max = Math.max(max, peak.max);
    }

    if (!Number.isFinite(min) || !Number.isFinite(max)) {
      min = 0;
      max = 0;
    }

    columns.push({
      x,
      width: Math.max(0.5, width),
      min: clamp(min / scale, -4, 4),
      max: clamp(max / scale, -4, 4),
      fade: fadeFactorAtTick(
        fractionMid * lengthTicks,
        lengthTicks,
        clip.fadeInTicks,
        clip.fadeOutTicks,
      ),
    });
  }

  return columns;
}

export function waveformMaxAbs(
  columns: readonly WaveformColumn[],
  gainDb: number,
): number {
  const gain = gainFactorForDb(gainDb);
  let maximum = 0;

  for (const column of columns) {
    const scale = gain * column.fade;

    maximum = Math.max(
      maximum,
      Math.min(1, Math.abs(column.min * scale)),
      Math.min(1, Math.abs(column.max * scale)),
    );
  }

  return maximum;
}
