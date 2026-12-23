import type { ReactElement } from "react";

import { tickToPx } from "../../../utils/timeline-model";
import {
  gainFactorForDb,
  waveformMaxAbs,
  type WaveformColumn,
} from "../../../utils/audio-waveform";

interface AudioWaveformSvgProps {
  readonly columns: readonly WaveformColumn[];
  readonly gainDb: number;
  readonly fadeInTicks: number;
  readonly fadeOutTicks: number;
  readonly ppq: number;
  readonly pixelsPerQuarter: number;
  readonly contentWidth: number;
}

function clampUnit(value: number): number {
  return Math.min(1, Math.max(-1, value));
}

export function AudioWaveformSvg({
  columns,
  gainDb,
  fadeInTicks,
  fadeOutTicks,
  ppq,
  pixelsPerQuarter,
  contentWidth,
}: AudioWaveformSvgProps): ReactElement {
  const gain = gainFactorForDb(gainDb);
  const maxAbs = waveformMaxAbs(columns, gainDb);
  const fadeInPx = Math.min(
    contentWidth,
    tickToPx(fadeInTicks, ppq, pixelsPerQuarter),
  );
  const fadeOutPx = Math.min(
    contentWidth,
    tickToPx(fadeOutTicks, ppq, pixelsPerQuarter),
  );
  const fadeOutStart = Math.max(0, contentWidth - fadeOutPx);
  const linePath = `M 0 96 L ${fadeInPx.toFixed(2)} 4 L ${fadeOutStart.toFixed(2)} 4 L ${contentWidth.toFixed(2)} 96`;
  const fillPath = `${linePath} L ${contentWidth.toFixed(2)} 100 L 0 100 Z`;

  return (
    <svg
      className="pointer-events-none absolute inset-[0] z-[2] block h-[100%] w-[100%] [color:var(--aw-wave-colour,var(--ab-blue))] audio-waveform-editor__wave-svg"
      data-testid="audio-waveform-svg"
      data-column-count={columns.length}
      data-wave-max-abs={maxAbs.toFixed(3)}
      data-gain-db={gainDb}
      data-content-width={Math.round(contentWidth)}
      viewBox={`0 0 ${String(Math.max(1, contentWidth))} 100`}
      preserveAspectRatio="none"
      width="100%"
      height="100%"
      aria-hidden="true"
    >
      <path
        className="[fill:var(--ab-orange)] [fill-opacity:0.08] audio-waveform-editor__fade-fill"
        d={fillPath}
        aria-hidden="true"
      />
      <g className="opacity-[0.92] audio-waveform-editor__wave-bars">
        {columns.map((column, index) => {
          const scale = gain * column.fade;
          const top = 50 - clampUnit(column.max * scale) * 44;
          const bottom = 50 - clampUnit(column.min * scale) * 44;
          const height = Math.max(0.8, Math.abs(bottom - top));

          return (
            <rect
              key={index}
              x={column.x}
              y={Math.min(top, bottom)}
              width={Math.max(0.5, column.width * 0.86)}
              height={height}
              fill="currentColor"
            />
          );
        })}
      </g>
      <path
        className="[stroke:var(--ab-orange)] [stroke-width:1] [stroke-opacity:0.95] [vector-effect:non-scaling-stroke] audio-waveform-editor__fade-line"
        data-testid="audio-editor-fade-envelope"
        data-fade-in-ticks={fadeInTicks}
        data-fade-out-ticks={fadeOutTicks}
        data-fade-in-px={fadeInPx.toFixed(2)}
        data-fade-out-px={fadeOutPx.toFixed(2)}
        d={linePath}
        fill="none"
        aria-hidden="true"
      />
    </svg>
  );
}
