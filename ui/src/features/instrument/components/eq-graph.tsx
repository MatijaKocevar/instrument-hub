import {
  useMemo,
  useRef,
  type PointerEvent as ReactPointerEvent,
  type ReactElement,
} from "react";

import type { ControlFxSpectrumState } from "../../../api/client";
import {
  EQ_MAX_FREQUENCY_HZ,
  EQ_MAX_GAIN_DB,
  EQ_MIN_FREQUENCY_HZ,
  EQ_MIN_GAIN_DB,
  eqResponseDb,
  type EqBand,
  type EqBandEdit,
} from "../utils/eq";

interface EqGraphProps {
  readonly bands: readonly EqBand[];
  readonly selectedIndex: number;
  readonly spectrum: ControlFxSpectrumState | null;
  readonly onSelectBand: (index: number) => void;
  readonly onBandChange: (index: number, edit: EqBandEdit) => void;
}

const viewWidth = 400;
const viewHeight = 120;
const plotLeft = 24;
const plotRight = 394;
const plotTop = 8;
const plotBottom = 102;
const spectrumFloorDb = -90;
const curvePoints = 128;
const frequencyGrid = [50, 100, 200, 500, 1000, 2000, 5000, 10000];
const frequencyLabels = [
  { value: 100, label: "100" },
  { value: 1000, label: "1k" },
  { value: 10000, label: "10k" },
];
const gainGrid = [12, 6, 0, -6, -12];
const gainLabels = [
  { value: 12, label: "+12" },
  { value: 0, label: "0" },
  { value: -12, label: "-12" },
];

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function frequencyToX(frequencyHz: number): number {
  const position =
    Math.log(
      clamp(frequencyHz, EQ_MIN_FREQUENCY_HZ, EQ_MAX_FREQUENCY_HZ) /
        EQ_MIN_FREQUENCY_HZ,
    ) / Math.log(EQ_MAX_FREQUENCY_HZ / EQ_MIN_FREQUENCY_HZ);

  return plotLeft + position * (plotRight - plotLeft);
}

function gainToY(gainDb: number): number {
  const position =
    (EQ_MAX_GAIN_DB - clamp(gainDb, EQ_MIN_GAIN_DB, EQ_MAX_GAIN_DB)) /
    (EQ_MAX_GAIN_DB - EQ_MIN_GAIN_DB);

  return plotTop + position * (plotBottom - plotTop);
}

function linePath(points: readonly (readonly [number, number])[]): string {
  if (points.length === 0) return "";

  return points
    .map(
      ([x, y], index) =>
        `${index === 0 ? "M" : "L"} ${x.toFixed(2)} ${y.toFixed(2)}`,
    )
    .join(" ");
}

export function EqGraph({
  bands,
  selectedIndex,
  spectrum,
  onSelectBand,
  onBandChange,
}: EqGraphProps): ReactElement {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{ bandIndex: number } | null>(null);

  const curve = useMemo(() => {
    const points: [number, number][] = [];

    for (let index = 0; index < curvePoints; ++index) {
      const t = index / (curvePoints - 1);
      const frequencyHz =
        EQ_MIN_FREQUENCY_HZ * (EQ_MAX_FREQUENCY_HZ / EQ_MIN_FREQUENCY_HZ) ** t;
      points.push([
        frequencyToX(frequencyHz),
        gainToY(eqResponseDb(bands, frequencyHz)),
      ]);
    }

    return linePath(points);
  }, [bands]);

  const spectrumShape = useMemo(() => {
    if (spectrum === null || spectrum.bins.length < 2) return null;

    const bins = spectrum.bins;
    const points: [number, number][] = bins.map((db, index) => {
      const x = plotLeft + (index / (bins.length - 1)) * (plotRight - plotLeft);
      const t = clamp((db - spectrumFloorDb) / (0 - spectrumFloorDb), 0, 1);

      return [x, plotBottom - t * (plotBottom - plotTop)];
    });

    const line = linePath(points);
    const area = `${line} L ${plotRight.toFixed(2)} ${plotBottom.toFixed(2)} L ${plotLeft.toFixed(2)} ${plotBottom.toFixed(2)} Z`;

    return { line, area };
  }, [spectrum]);

  const valuesForPointer = (
    event: ReactPointerEvent<HTMLDivElement>,
  ): EqBandEdit | null => {
    const rect = wrapperRef.current?.getBoundingClientRect();

    if (rect === undefined || rect.width <= 0 || rect.height <= 0) return null;

    const x = clamp(
      ((event.clientX - rect.left) / rect.width) * viewWidth,
      plotLeft,
      plotRight,
    );
    const y = clamp(
      ((event.clientY - rect.top) / rect.height) * viewHeight,
      plotTop,
      plotBottom,
    );
    const frequencyPosition = (x - plotLeft) / (plotRight - plotLeft);
    const frequencyHz =
      EQ_MIN_FREQUENCY_HZ *
      (EQ_MAX_FREQUENCY_HZ / EQ_MIN_FREQUENCY_HZ) ** frequencyPosition;
    const gainPosition = (y - plotTop) / (plotBottom - plotTop);
    const gainDb =
      EQ_MAX_GAIN_DB - gainPosition * (EQ_MAX_GAIN_DB - EQ_MIN_GAIN_DB);

    return {
      frequencyHz: Math.round(
        clamp(frequencyHz, EQ_MIN_FREQUENCY_HZ, EQ_MAX_FREQUENCY_HZ),
      ),
      gainDb:
        Math.round(clamp(gainDb, EQ_MIN_GAIN_DB, EQ_MAX_GAIN_DB) * 10) / 10,
    };
  };

  const moveBand = (
    event: ReactPointerEvent<HTMLDivElement>,
    bandIndex: number,
  ): void => {
    const edit = valuesForPointer(event);

    if (edit !== null) onBandChange(bandIndex, edit);
  };

  const startHandleDrag = (
    bandIndex: number,
    event: ReactPointerEvent<SVGGElement>,
  ): void => {
    if (event.button !== 0) return;

    event.preventDefault();
    event.stopPropagation();
    onSelectBand(bandIndex);
    dragRef.current = { bandIndex };

    try {
      wrapperRef.current?.setPointerCapture(event.pointerId);
    } catch {}
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>): void => {
    const drag = dragRef.current;

    if (drag !== null) moveBand(event, drag.bandIndex);
  };

  const onPointerEnd = (event: ReactPointerEvent<HTMLDivElement>): void => {
    if (dragRef.current === null) return;

    dragRef.current = null;

    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId);
  };

  const handleRadius = 8;
  const handleTextY = 3;

  return (
    <div
      ref={wrapperRef}
      className="relative h-[120px] w-full flex-none touch-none select-none overflow-hidden [border:1px_solid_var(--ab-line)] instrument__eq-graph"
      data-testid="fx-eq-graph"
      data-selected-band={bands[selectedIndex]?.key ?? "low"}
      data-spectrum={spectrum === null ? "off" : String(spectrum.bins.length)}
      data-help="Drag a numbered handle to change an EQ band's frequency and gain."
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
    >
      <svg
        viewBox={`0 0 ${String(viewWidth)} ${String(viewHeight)}`}
        preserveAspectRatio="none"
        className="block h-[120px] w-full"
        role="img"
        aria-label="EQ frequency response and live input spectrum"
      >
        <rect
          x={plotLeft}
          y={plotTop}
          width={plotRight - plotLeft}
          height={plotBottom - plotTop}
          className="[fill:var(--ab-deep)] [stroke:var(--ab-line)]"
          strokeWidth="1"
        />

        {frequencyGrid.map((frequency) => {
          const x = frequencyToX(frequency);
          const major = frequencyLabels.some(
            (entry) => entry.value === frequency,
          );

          return (
            <line
              key={`frequency-${String(frequency)}`}
              x1={x}
              y1={plotTop}
              x2={x}
              y2={plotBottom}
              className={
                major
                  ? "[stroke:var(--ab-line-soft)] [stroke-opacity:0.55]"
                  : "[stroke:var(--ab-line-soft)] [stroke-opacity:0.22]"
              }
              strokeWidth="1"
            />
          );
        })}

        {gainGrid.map((gain) => {
          const y = gainToY(gain);

          return (
            <line
              key={`gain-${String(gain)}`}
              x1={plotLeft}
              y1={y}
              x2={plotRight}
              y2={y}
              className={
                gain === 0
                  ? "[stroke:var(--ab-line-soft)] [stroke-opacity:0.7]"
                  : "[stroke:var(--ab-line-soft)] [stroke-opacity:0.22]"
              }
              strokeWidth="1"
            />
          );
        })}

        {spectrumShape === null ? null : (
          <>
            <path
              d={spectrumShape.area}
              className="[fill:var(--ab-line-soft)] [fill-opacity:0.28]"
              data-testid="fx-eq-spectrum-fill"
            />
            <path
              d={spectrumShape.line}
              className="[fill:none] [stroke:var(--ab-muted)] [stroke-opacity:0.7]"
              strokeWidth="1.2"
              strokeLinejoin="round"
              data-testid="fx-eq-spectrum"
            />
          </>
        )}

        <path
          d={curve}
          className="[fill:none] [stroke:var(--ab-blue)]"
          strokeWidth="2"
          strokeLinejoin="round"
          data-testid="fx-eq-curve"
        />

        {bands.map((band, index) => {
          const x = frequencyToX(band.frequencyHz);
          const y = gainToY(band.gainDb);
          const selected = index === selectedIndex;

          return (
            <g
              key={band.key}
              className={`cursor-grab active:cursor-grabbing${band.enabled ? "" : " opacity-[0.55]"}`}
              data-testid={`fx-eq-handle-${band.key}`}
              data-enabled={band.enabled ? "true" : "false"}
              data-selected={selected ? "true" : "false"}
              data-frequency-hz={String(Math.round(band.frequencyHz))}
              data-gain-db={band.gainDb.toFixed(1)}
              data-help={`Drag to set ${band.label} frequency and gain.`}
              onPointerDown={(event) => {
                startHandleDrag(index, event);
              }}
            >
              <title>{`${band.label}: ${String(Math.round(band.frequencyHz))} Hz, ${band.gainDb.toFixed(1)} dB`}</title>
              <circle
                cx={x}
                cy={y}
                r={handleRadius}
                className={
                  band.enabled
                    ? "[fill:var(--ab-orange)]"
                    : "[fill:var(--ab-dim)]"
                }
                stroke={selected ? "var(--ab-text-bright)" : "var(--ab-deep)"}
                strokeWidth={selected ? "2" : "1"}
              />
              <text
                x={x}
                y={y + handleTextY}
                textAnchor="middle"
                className="pointer-events-none select-none [fill:var(--ab-deep)] [font-family:var(--ih-mono)] text-[9px] font-bold"
              >
                {String(index + 1)}
              </text>
            </g>
          );
        })}

        {frequencyLabels.map((entry) => (
          <text
            key={`label-${String(entry.value)}`}
            x={frequencyToX(entry.value)}
            y={viewHeight - 4}
            textAnchor="middle"
            className="pointer-events-none select-none [fill:var(--ab-dim)] [font-family:var(--ih-mono)] text-[8px]"
          >
            {entry.label}
          </text>
        ))}

        {gainLabels.map((entry) => (
          <text
            key={`gain-label-${String(entry.value)}`}
            x={plotLeft - 4}
            y={gainToY(entry.value) + 2.5}
            textAnchor="end"
            className="pointer-events-none select-none [fill:var(--ab-dim)] [font-family:var(--ih-mono)] text-[8px]"
          >
            {entry.label}
          </text>
        ))}
      </svg>
    </div>
  );
}
