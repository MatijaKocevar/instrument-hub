import { useEffect, useMemo } from "react";
import type { ReactElement } from "react";

import type {
  ControlArrangementAudioClip,
  ControlWaveformPeak,
} from "../../api/client";

const MAX_BUCKETS = 160;
const PLACEHOLDER_BARS = 28;

interface AudioClipPreviewProps {
  readonly clip: ControlArrangementAudioClip;
  readonly peaks: readonly ControlWaveformPeak[] | undefined;
  readonly decodeStatus: string;
  readonly assetError: string;
  readonly onLoadPeaks: (assetId: string) => void;
}

function samplePeaks(
  peaks: readonly ControlWaveformPeak[],
): readonly ControlWaveformPeak[] {
  if (peaks.length <= MAX_BUCKETS) return peaks;

  const size = Math.ceil(peaks.length / MAX_BUCKETS);
  const sampled: ControlWaveformPeak[] = [];

  for (let start = 0; start < peaks.length; start += size) {
    let min = 1;
    let max = -1;

    for (
      let index = start;
      index < Math.min(peaks.length, start + size);
      index += 1
    ) {
      const peak = peaks[index];

      if (peak === undefined) continue;

      min = Math.min(min, peak.min);
      max = Math.max(max, peak.max);
    }

    if (max >= min) sampled.push({ min, max });
  }

  return sampled;
}

function placeholderBars(): ReactElement[] {
  return Array.from({ length: PLACEHOLDER_BARS }, (_, index) => {
    const amplitude = 0.25 + Math.abs(Math.sin((index + 1) * 0.62)) * 0.55;
    const height = amplitude * 16;

    return (
      <rect
        key={index}
        x={(index / PLACEHOLDER_BARS) * 100 + 0.4}
        y={12 - height / 2}
        width={100 / PLACEHOLDER_BARS - 0.8}
        height={height}
        rx={0.5}
        fill="currentColor"
        opacity={0.4}
      />
    );
  });
}

export function AudioClipPreview({
  clip,
  peaks,
  decodeStatus,
  assetError,
  onLoadPeaks,
}: AudioClipPreviewProps): ReactElement {
  useEffect(() => {
    if (decodeStatus === "ready" && peaks === undefined)
      onLoadPeaks(clip.assetId);
  }, [clip.assetId, decodeStatus, onLoadPeaks, peaks]);

  const buckets = useMemo(
    () => (peaks !== undefined ? samplePeaks(peaks) : []),
    [peaks],
  );
  const maxAmplitude = useMemo(() => {
    let maximum = 0;

    for (const peak of buckets) {
      maximum = Math.max(maximum, Math.abs(peak.min), Math.abs(peak.max));
    }

    return Math.max(0.05, maximum);
  }, [buckets]);
  const state =
    decodeStatus === "error"
      ? "error"
      : peaks !== undefined
        ? "peaks"
        : decodeStatus === "loading"
          ? "loading"
          : "placeholder";

  return (
    <div
      className="arrangement-clip__preview arrangement-clip__preview--audio"
      data-testid="clip-audio-preview"
      data-state={state}
      data-peak-count={buckets.length}
      data-decode-status={decodeStatus}
      title={assetError.length > 0 ? assetError : undefined}
    >
      {state === "peaks" ? (
        <svg
          className="arrangement-clip__svg"
          viewBox="0 0 100 24"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {buckets.map((peak, index) => {
            const top =
              12 - Math.min(1, Math.max(-1, peak.max / maxAmplitude)) * 10;
            const bottom =
              12 - Math.min(1, Math.max(-1, peak.min / maxAmplitude)) * 10;
            const height = Math.max(0.8, Math.abs(bottom - top));

            return (
              <rect
                key={index}
                x={(index / buckets.length) * 100}
                y={Math.min(top, bottom)}
                width={Math.max(0.25, (100 / buckets.length) * 0.72)}
                height={height}
                rx={0.35}
                fill="currentColor"
              />
            );
          })}
        </svg>
      ) : state === "error" ? (
        <span className="arrangement-clip__preview-error">
          Audio unavailable
        </span>
      ) : (
        <svg
          className="arrangement-clip__svg"
          viewBox="0 0 100 24"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {placeholderBars()}
        </svg>
      )}
    </div>
  );
}
