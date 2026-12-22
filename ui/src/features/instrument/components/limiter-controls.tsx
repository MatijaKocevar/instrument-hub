import { useEffect, useRef, useState, type ReactElement } from "react";

import type {
  ControlFxInsert,
  ControlFxInsertUpdate,
  ControlFxMeterState,
} from "../../../api/client";

const DEFAULT_THRESHOLD_DB = -0.3;
const DEFAULT_RELEASE_MS = 50;
const DEFAULT_MAKEUP_DB = 0;
const METER_POLL_MS = 80;
const MAX_METER_REDUCTION_DB = 24;

interface LimiterControlsProps {
  readonly slot: number;
  readonly index: number;
  readonly insert: ControlFxInsert;
  readonly active?: boolean;
  readonly read?: (slot: number, index: number) => Promise<ControlFxMeterState>;
  readonly onUpdate?: (update: ControlFxInsertUpdate) => void;
}

interface LimiterSliderProps {
  readonly id: string;
  readonly label: string;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly value: number;
  readonly display: string;
  readonly testId: string;
  readonly onChange: (value: number) => void;
}

function clampNumber(
  value: number | undefined,
  min: number,
  max: number,
  fallback: number,
): number {
  if (value === undefined || !Number.isFinite(value)) return fallback;

  return Math.min(max, Math.max(min, value));
}

function LimiterSlider({
  id,
  label,
  min,
  max,
  step,
  value,
  display,
  testId,
  onChange,
}: LimiterSliderProps): ReactElement {
  return (
    <label
      className="grid grid-cols-[52px_minmax(0,_1fr)_54px] items-center gap-[var(--ih-space-1)] instrument__limiter-row"
      htmlFor={id}
    >
      <span className="text-[var(--ih-muted)] text-[12px] instrument__limiter-label">
        {label}
      </span>
      <input
        id={id}
        className="w-[100%] [accent-color:var(--ih-accent)] [touch-action:manipulation] instrument__limiter-fader"
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        data-testid={testId}
        data-value={value.toFixed(3)}
        onChange={(event) => {
          onChange(Number(event.currentTarget.value));
        }}
      />
      <output className="text-[var(--ih-text-bright)] [font-family:var(--ih-mono)] text-[11px] [font-variant-numeric:tabular-nums] text-right instrument__limiter-value">
        {display}
      </output>
    </label>
  );
}

export function LimiterControls({
  slot,
  index,
  insert,
  active = false,
  read,
  onUpdate,
}: LimiterControlsProps): ReactElement {
  const thresholdDb = clampNumber(
    insert.parameters.thresholdDb,
    -60,
    0,
    DEFAULT_THRESHOLD_DB,
  );
  const releaseMs = clampNumber(
    insert.parameters.releaseMs,
    1,
    2000,
    DEFAULT_RELEASE_MS,
  );
  const makeupDb = clampNumber(
    insert.parameters.makeupDb,
    -24,
    24,
    DEFAULT_MAKEUP_DB,
  );
  const baseId = `limiter-${String(insert.index)}`;
  const readRef = useRef(read);
  readRef.current = read;
  const [gainReductionDb, setGainReductionDb] = useState(0);

  useEffect(() => {
    const reader = readRef.current;

    if (!active || insert.bypassed || reader === undefined) {
      setGainReductionDb(0);
      return;
    }

    let cancelled = false;
    let inFlight = false;

    const readOnce = async (): Promise<void> => {
      if (inFlight || cancelled) return;

      inFlight = true;

      try {
        const next = await reader(slot, index);

        if (!cancelled) setGainReductionDb(next.gainReductionDb);
      } catch {
        if (!cancelled) setGainReductionDb(0);
      } finally {
        inFlight = false;
      }
    };

    void readOnce();
    const timer = window.setInterval(() => {
      void readOnce();
    }, METER_POLL_MS);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [active, index, insert.bypassed, slot]);

  const updateParameters = (parameters: Record<string, number>): void => {
    onUpdate?.({ parameters });
  };
  const metered = read !== undefined;
  const reduction = Math.min(
    MAX_METER_REDUCTION_DB,
    Math.max(0, -gainReductionDb),
  );
  const reductionText = !metered
    ? "—"
    : gainReductionDb <= -0.05
      ? `${gainReductionDb.toFixed(1)} dB`
      : "0.0 dB";

  return (
    <details
      open
      className="mt-[var(--ih-space-1)] pt-[var(--ih-space-1)] [border-top:1px_solid_var(--ih-border)] instrument__limiter"
      data-testid="fx-limiter"
      data-gr={metered ? gainReductionDb.toFixed(2) : "unavailable"}
    >
      <summary className="flex items-center justify-between gap-[var(--ih-space-1)] text-[var(--ih-muted)] cursor-pointer text-[12px] font-semibold [list-style:none] select-none [&::-webkit-details-marker]:hidden [&::before]:content-['▾'] [&::before]:text-[var(--ih-muted)] [&::before]:text-[10px] instrument__limiter-summary">
        <span>Limiter controls</span>
        <span className="text-[var(--ih-text-bright)] [font-family:var(--ih-mono)] text-[11px] tracking-[0.02em] instrument__limiter-summary-gr">
          GR {reductionText}
        </span>
      </summary>

      <div className="flex flex-col gap-[6px] mt-[var(--ih-space-2)] instrument__limiter-body">
        <div className="flex flex-col gap-[3px]" data-testid="fx-limiter-meter">
          <div className="flex items-baseline justify-between gap-[var(--ih-space-1)]">
            <span className="text-[var(--ih-muted)] text-[11px]">
              Gain reduction
            </span>
            <span
              className="text-[var(--ih-text-bright)] [font-family:var(--ih-mono)] text-[11px] [font-variant-numeric:tabular-nums]"
              data-testid="fx-limiter-gr"
              data-value={metered ? gainReductionDb.toFixed(2) : "unavailable"}
            >
              {reductionText}
            </span>
          </div>
          <div
            className="h-[4px] overflow-hidden rounded-[999px] [background:var(--ih-inset)] [border:1px_solid_var(--ih-border)]"
            aria-hidden="true"
          >
            <div
              className="h-[100%] [background:var(--ih-accent)] [transition:width_60ms_linear] motion-reduce:[transition:none]"
              style={{
                width: `${((reduction / MAX_METER_REDUCTION_DB) * 100).toFixed(1)}%`,
              }}
              data-percent={(
                (reduction / MAX_METER_REDUCTION_DB) *
                100
              ).toFixed(1)}
            />
          </div>
        </div>

        <LimiterSlider
          id={`${baseId}-threshold`}
          label="Ceiling"
          min={-60}
          max={0}
          step={0.1}
          value={thresholdDb}
          display={`${thresholdDb.toFixed(1)} dB`}
          testId="fx-limiter-threshold"
          onChange={(value) => {
            updateParameters({ thresholdDb: value });
          }}
        />

        <LimiterSlider
          id={`${baseId}-release`}
          label="Release"
          min={1}
          max={2000}
          step={1}
          value={releaseMs}
          display={`${String(Math.round(releaseMs))} ms`}
          testId="fx-limiter-release"
          onChange={(value) => {
            updateParameters({ releaseMs: value });
          }}
        />

        <LimiterSlider
          id={`${baseId}-makeup`}
          label="Makeup"
          min={-24}
          max={24}
          step={0.5}
          value={makeupDb}
          display={`${makeupDb > 0 ? "+" : ""}${makeupDb.toFixed(1)} dB`}
          testId="fx-limiter-makeup"
          onChange={(value) => {
            updateParameters({ makeupDb: value });
          }}
        />
      </div>
    </details>
  );
}
