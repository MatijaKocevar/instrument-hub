import { useEffect, useMemo } from "react";
import type { ReactElement } from "react";

import type {
  ControlArrangementAudioAsset,
  ControlArrangementAudioClip,
  ControlWaveformPeak,
} from "../../../api/client";
import {
  buildWaveformColumns,
  gainFactorForDb,
  sanitizePeaks,
  waveformMaxAbs,
} from "../utils/audio-waveform";

const PLACEHOLDER_BARS = 28;
const PREVIEW_COLUMNS_WIDTH = 0.8;

interface AudioClipPreviewProps {
  readonly clip: ControlArrangementAudioClip;
  readonly asset: ControlArrangementAudioAsset | undefined;
  readonly peaks: readonly ControlWaveformPeak[] | undefined;
  readonly peakError: string;
  readonly decodeStatus: string;
  readonly assetError: string;
  readonly onLoadPeaks: (assetId: string) => void;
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

function clampUnit(value: number): number {
  return Math.min(1, Math.max(-1, value));
}

export function AudioClipPreview({
  clip,
  asset,
  peaks,
  peakError,
  decodeStatus,
  assetError,
  onLoadPeaks,
}: AudioClipPreviewProps): ReactElement {
  useEffect(() => {
    if (
      decodeStatus === "ready" &&
      peaks === undefined &&
      peakError.length === 0
    )
      onLoadPeaks(clip.assetId);
  }, [clip.assetId, decodeStatus, onLoadPeaks, peakError, peaks]);

  const sanitized = useMemo(() => sanitizePeaks(peaks), [peaks]);
  const columns = useMemo(() => {
    if (sanitized.state !== "ready") return [];

    return buildWaveformColumns({
      peaks: sanitized.peaks,
      peakBucketFrames: asset?.peakBucketFrames ?? 0,
      assetLengthSamples: asset?.lengthSamples ?? 0,
      clip,
      referenceMax: sanitized.maxAbs,
      contentWidthPx: 100,
      startPx: 0,
      endPx: 100,
      columnWidthPx: PREVIEW_COLUMNS_WIDTH,
    });
  }, [asset?.lengthSamples, asset?.peakBucketFrames, clip, sanitized]);

  const errorText =
    assetError.length > 0
      ? assetError
      : peakError.length > 0
        ? peakError
        : (sanitized.error ?? "");
  const state =
    assetError.length > 0 ||
    peakError.length > 0 ||
    sanitized.state === "corrupt" ||
    sanitized.state === "empty"
      ? "error"
      : sanitized.state === "ready"
        ? "peaks"
        : decodeStatus === "loading"
          ? "loading"
          : "placeholder";
  const gain = gainFactorForDb(clip.gainDb);
  const maxAbs = useMemo(
    () => waveformMaxAbs(columns, clip.gainDb),
    [clip.gainDb, columns],
  );
  const fadeInX = (clip.fadeInTicks / Math.max(1, clip.lengthTicks)) * 100;
  const fadeOutX =
    100 - (clip.fadeOutTicks / Math.max(1, clip.lengthTicks)) * 100;

  return (
    <div
      className="relative w-[100%] h-[100%] overflow-hidden arrangement-clip__preview text-[var(--clip-text,#191919)] opacity-[0.72] arrangement-clip__preview--audio"
      data-testid="clip-audio-preview"
      data-state={state}
      data-peak-count={columns.length}
      data-column-count={columns.length}
      data-decode-status={decodeStatus}
      data-source-offset-samples={clip.sourceOffsetSamples}
      data-length-samples={clip.lengthSamples}
      data-gain-db={clip.gainDb}
      data-fade-in-ticks={clip.fadeInTicks}
      data-fade-out-ticks={clip.fadeOutTicks}
      data-muted={clip.muted ? "true" : "false"}
      data-channels={asset?.channels ?? ""}
      data-wave-max-abs={maxAbs.toFixed(3)}
      title={errorText.length > 0 ? errorText : undefined}
    >
      {state === "peaks" ? (
        <svg
          className="block w-[100%] h-[100%] arrangement-clip__svg"
          viewBox="0 0 100 24"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {columns.map((column, index) => {
            const scale = gain * column.fade;
            const top = 12 - clampUnit(column.max * scale) * 10;
            const bottom = 12 - clampUnit(column.min * scale) * 10;
            const height = Math.max(0.5, Math.abs(bottom - top));

            return (
              <rect
                key={index}
                x={column.x}
                y={Math.min(top, bottom)}
                width={Math.max(0.25, column.width * 0.85)}
                height={height}
                rx={0.3}
                fill="currentColor"
              />
            );
          })}
          <path
            data-testid="clip-audio-fade-envelope"
            d={`M 0 23 L ${fadeInX.toFixed(2)} 1 L ${fadeOutX.toFixed(2)} 1 L 100 23 Z`}
            fill="currentColor"
            fillOpacity={0.1}
            stroke="currentColor"
            strokeOpacity={0.55}
            strokeWidth={1}
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      ) : state === "error" ? (
        <span className="absolute top-[50%] left-[4px] [transform:translateY(-50%)] text-[9px] font-semibold whitespace-nowrap arrangement-clip__preview-error">
          {sanitized.state === "corrupt"
            ? "Waveform corrupt"
            : "Audio unavailable"}
        </span>
      ) : (
        <svg
          className="block w-[100%] h-[100%] arrangement-clip__svg"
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
