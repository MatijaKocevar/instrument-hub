import { useEffect, useRef, useState, type ReactElement } from "react";

import type {
  ControlFxInsert,
  ControlFxInsertUpdate,
  ControlFxMeterState,
} from "../../../api/client";
import { DeEsserSlider } from "./deesser-slider";

const DEFAULTS = {
  frequencyHz: 6000,
  bandwidth: 1.5,
  thresholdDb: -30,
  reductionDb: 12,
  attackMs: 1,
  releaseMs: 80,
} as const;
const METER_POLL_MS = 80;
const MAX_REDUCTION_DB = 24;

interface DeEsserControlsProps {
  readonly slot: number;
  readonly index: number;
  readonly insert: ControlFxInsert;
  readonly active?: boolean;
  readonly read?: (slot: number, index: number) => Promise<ControlFxMeterState>;
  readonly onUpdate?: (update: ControlFxInsertUpdate) => void;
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

export function DeEsserControls({
  slot,
  index,
  insert,
  active = false,
  read,
  onUpdate,
}: DeEsserControlsProps): ReactElement {
  const frequencyHz = clampNumber(
    insert.parameters.frequencyHz,
    2000,
    12000,
    DEFAULTS.frequencyHz,
  );
  const bandwidth = clampNumber(
    insert.parameters.bandwidth,
    0.25,
    4,
    DEFAULTS.bandwidth,
  );
  const thresholdDb = clampNumber(
    insert.parameters.thresholdDb,
    -60,
    0,
    DEFAULTS.thresholdDb,
  );
  const reductionDb = clampNumber(
    insert.parameters.reductionDb,
    0,
    24,
    DEFAULTS.reductionDb,
  );
  const attackMs = clampNumber(
    insert.parameters.attackMs,
    0.1,
    100,
    DEFAULTS.attackMs,
  );
  const releaseMs = clampNumber(
    insert.parameters.releaseMs,
    1,
    1000,
    DEFAULTS.releaseMs,
  );
  const baseId = `deesser-${String(insert.index)}`;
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
  const reducing = gainReductionDb <= -0.05;
  const reduction = Math.min(MAX_REDUCTION_DB, Math.max(0, -gainReductionDb));
  const reductionText = !metered
    ? "—"
    : reducing
      ? `${gainReductionDb.toFixed(1)} dB`
      : "0.0 dB";
  const stateText = !metered
    ? "—"
    : insert.bypassed
      ? "Bypassed"
      : active
        ? reducing
          ? "Reducing"
          : "Clear"
        : "Idle";

  return (
    <details
      open
      className="mt-[var(--ih-space-1)] pt-[var(--ih-space-1)] [border-top:1px_solid_var(--ih-border)] instrument__deesser"
      data-testid="fx-deesser"
      data-reducing={metered ? (reducing ? "true" : "false") : "unavailable"}
      data-gr={metered ? gainReductionDb.toFixed(2) : "unavailable"}
    >
      <summary className="flex items-center justify-between gap-[var(--ih-space-1)] text-[var(--ih-muted)] cursor-pointer text-[12px] font-semibold [list-style:none] select-none [&::-webkit-details-marker]:hidden [&::before]:content-['▾'] [&::before]:text-[var(--ih-muted)] [&::before]:text-[10px] instrument__deesser-summary">
        <span>De-esser controls</span>
        <span className="text-[var(--ih-text-bright)] [font-family:var(--ih-mono)] text-[11px] tracking-[0.02em] instrument__deesser-summary-state">
          {stateText} {reductionText}
        </span>
      </summary>

      <div className="flex flex-col gap-[6px] mt-[var(--ih-space-2)] instrument__deesser-body">
        <div className="flex flex-col gap-[3px]" data-testid="fx-deesser-meter">
          <div className="flex items-baseline justify-between gap-[var(--ih-space-1)]">
            <span className="text-[var(--ih-muted)] text-[11px]">
              Gain reduction
            </span>
            <span
              className="text-[var(--ih-text-bright)] [font-family:var(--ih-mono)] text-[11px] [font-variant-numeric:tabular-nums]"
              data-testid="fx-deesser-gr"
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
                width: `${((reduction / MAX_REDUCTION_DB) * 100).toFixed(1)}%`,
              }}
              data-percent={((reduction / MAX_REDUCTION_DB) * 100).toFixed(1)}
            />
          </div>
        </div>

        <DeEsserSlider
          id={`${baseId}-frequency`}
          label="Freq"
          min={2000}
          max={12000}
          step={50}
          value={frequencyHz}
          display={`${(frequencyHz / 1000).toFixed(1)} kHz`}
          testId="fx-deesser-frequency"
          onChange={(value) => {
            updateParameters({ frequencyHz: value });
          }}
        />

        <DeEsserSlider
          id={`${baseId}-bandwidth`}
          label="Band"
          min={0.25}
          max={4}
          step={0.05}
          value={bandwidth}
          display={`${bandwidth.toFixed(2)} oct`}
          testId="fx-deesser-bandwidth"
          onChange={(value) => {
            updateParameters({ bandwidth: value });
          }}
        />

        <DeEsserSlider
          id={`${baseId}-threshold`}
          label="Thresh"
          min={-60}
          max={0}
          step={0.5}
          value={thresholdDb}
          display={`${thresholdDb.toFixed(1)} dB`}
          testId="fx-deesser-threshold"
          onChange={(value) => {
            updateParameters({ thresholdDb: value });
          }}
        />

        <DeEsserSlider
          id={`${baseId}-reduction`}
          label="Reduct"
          min={0}
          max={24}
          step={0.5}
          value={reductionDb}
          display={`${reductionDb.toFixed(1)} dB`}
          testId="fx-deesser-reduction"
          onChange={(value) => {
            updateParameters({ reductionDb: value });
          }}
        />

        <DeEsserSlider
          id={`${baseId}-attack`}
          label="Attack"
          min={0.1}
          max={100}
          step={0.1}
          value={attackMs}
          display={`${attackMs.toFixed(1)} ms`}
          testId="fx-deesser-attack"
          onChange={(value) => {
            updateParameters({ attackMs: value });
          }}
        />

        <DeEsserSlider
          id={`${baseId}-release`}
          label="Release"
          min={1}
          max={1000}
          step={1}
          value={releaseMs}
          display={`${String(Math.round(releaseMs))} ms`}
          testId="fx-deesser-release"
          onChange={(value) => {
            updateParameters({ releaseMs: value });
          }}
        />
      </div>
    </details>
  );
}
