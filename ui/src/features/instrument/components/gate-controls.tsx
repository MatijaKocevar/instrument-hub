import { useEffect, useRef, useState, type ReactElement } from "react";

import type {
  ControlFxInsert,
  ControlFxInsertUpdate,
  ControlFxMeterState,
} from "../../../api/client";
import { GateSlider } from "./gate-slider";

const DEFAULTS = {
  thresholdDb: -40,
  rangeDb: -40,
  attackMs: 5,
  holdMs: 50,
  releaseMs: 150,
} as const;
const METER_POLL_MS = 80;
const MAX_ATTENUATION_DB = 80;

interface GateControlsProps {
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

export function GateControls({
  slot,
  index,
  insert,
  active = false,
  read,
  onUpdate,
}: GateControlsProps): ReactElement {
  const thresholdDb = clampNumber(
    insert.parameters.thresholdDb,
    -80,
    0,
    DEFAULTS.thresholdDb,
  );
  const rangeDb = clampNumber(
    insert.parameters.rangeDb,
    -80,
    0,
    DEFAULTS.rangeDb,
  );
  const attackMs = clampNumber(
    insert.parameters.attackMs,
    0.1,
    100,
    DEFAULTS.attackMs,
  );
  const holdMs = clampNumber(
    insert.parameters.holdMs,
    0,
    1000,
    DEFAULTS.holdMs,
  );
  const releaseMs = clampNumber(
    insert.parameters.releaseMs,
    1,
    2000,
    DEFAULTS.releaseMs,
  );
  const baseId = `gate-${String(insert.index)}`;
  const readRef = useRef(read);
  readRef.current = read;
  const [gainReductionDb, setGainReductionDb] = useState(0);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const reader = readRef.current;

    if (!active || insert.bypassed || reader === undefined) {
      setGainReductionDb(0);
      setOpen(false);
      return;
    }

    let cancelled = false;
    let inFlight = false;

    const readOnce = async (): Promise<void> => {
      if (inFlight || cancelled) return;

      inFlight = true;

      try {
        const next = await reader(slot, index);

        if (!cancelled) {
          setGainReductionDb(next.gainReductionDb);
          setOpen(next.open);
        }
      } catch {
        if (!cancelled) {
          setGainReductionDb(0);
          setOpen(false);
        }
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
  const attenuation = Math.min(
    MAX_ATTENUATION_DB,
    Math.max(0, -gainReductionDb),
  );
  const attenuationText = !metered
    ? "—"
    : gainReductionDb <= -0.05
      ? `${gainReductionDb.toFixed(1)} dB`
      : "0.0 dB";
  const stateText = !metered
    ? "—"
    : insert.bypassed
      ? "Bypassed"
      : active
        ? open
          ? "Open"
          : "Closed"
        : "Idle";

  return (
    <details
      open
      className="mt-[2px] pt-[2px] [border-top:1px_solid_var(--ab-line)] instrument__gate"
      data-testid="fx-gate"
      data-open={metered ? (open ? "true" : "false") : "unavailable"}
      data-attenuation={metered ? gainReductionDb.toFixed(2) : "unavailable"}
    >
      <summary
        className="flex h-[18px] items-center justify-between gap-[4px] text-[var(--ab-muted)] cursor-pointer text-[10px] font-semibold [list-style:none] select-none [&::-webkit-details-marker]:hidden [&::before]:content-['▾'] [&::before]:text-[var(--ab-muted)] [&::before]:text-[9px] instrument__gate-summary"
        data-help="Show or hide the gate controls."
        title="Gate controls"
      >
        <span>Gate controls</span>
        <span className="text-[var(--ab-text-bright)] [font-family:var(--ih-mono)] text-[9px] tracking-[0.02em] instrument__gate-summary-state">
          {stateText} {attenuationText}
        </span>
      </summary>

      <div className="mt-[3px] flex flex-wrap items-start gap-x-[6px] gap-y-[4px] instrument__gate-body">
        <div
          className="flex w-full flex-col gap-[2px]"
          data-testid="fx-gate-meter"
        >
          <div className="flex items-baseline justify-between gap-[4px]">
            <span className="text-[var(--ab-muted)] text-[9px]">
              Attenuation
            </span>
            <span
              className="text-[var(--ab-text-bright)] [font-family:var(--ih-mono)] text-[9px] [font-variant-numeric:tabular-nums]"
              data-testid="fx-gate-attenuation"
              data-value={metered ? gainReductionDb.toFixed(2) : "unavailable"}
            >
              {attenuationText}
            </span>
          </div>
          <div
            className="h-[3px] overflow-hidden [background:var(--ab-deep)] [border:1px_solid_var(--ab-line)]"
            aria-hidden="true"
          >
            <div
              className="h-[100%] [background:var(--ab-orange)] [transition:width_60ms_linear] motion-reduce:[transition:none]"
              style={{
                width: `${((attenuation / MAX_ATTENUATION_DB) * 100).toFixed(1)}%`,
              }}
              data-percent={((attenuation / MAX_ATTENUATION_DB) * 100).toFixed(
                1,
              )}
            />
          </div>
        </div>

        <GateSlider
          id={`${baseId}-threshold`}
          label="Thresh"
          min={-80}
          max={0}
          step={0.5}
          value={thresholdDb}
          display={`${thresholdDb.toFixed(1)} dB`}
          testId="fx-gate-threshold"
          help="Set the gate threshold in decibels."
          onChange={(value) => {
            updateParameters({ thresholdDb: value });
          }}
        />

        <GateSlider
          id={`${baseId}-range`}
          label="Range"
          min={-80}
          max={0}
          step={0.5}
          value={rangeDb}
          display={`${rangeDb.toFixed(1)} dB`}
          testId="fx-gate-range"
          help="Set how far the gate attenuates below the threshold."
          onChange={(value) => {
            updateParameters({ rangeDb: value });
          }}
        />

        <GateSlider
          id={`${baseId}-attack`}
          label="Attack"
          min={0.1}
          max={100}
          step={0.1}
          value={attackMs}
          display={`${attackMs.toFixed(1)} ms`}
          testId="fx-gate-attack"
          help="Set how quickly the gate opens in milliseconds."
          onChange={(value) => {
            updateParameters({ attackMs: value });
          }}
        />

        <GateSlider
          id={`${baseId}-hold`}
          label="Hold"
          min={0}
          max={1000}
          step={1}
          value={holdMs}
          display={`${String(Math.round(holdMs))} ms`}
          testId="fx-gate-hold"
          help="Set how long the gate stays open after the signal falls."
          onChange={(value) => {
            updateParameters({ holdMs: value });
          }}
        />

        <GateSlider
          id={`${baseId}-release`}
          label="Release"
          min={1}
          max={2000}
          step={1}
          value={releaseMs}
          display={`${String(Math.round(releaseMs))} ms`}
          testId="fx-gate-release"
          help="Set how quickly the gate closes in milliseconds."
          onChange={(value) => {
            updateParameters({ releaseMs: value });
          }}
        />
      </div>
    </details>
  );
}
