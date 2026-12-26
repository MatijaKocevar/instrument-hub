import { useMemo, useState, type ReactElement } from "react";

import type {
  ControlFxInsert,
  ControlFxInsertUpdate,
  ControlFxSpectrumState,
} from "../../../api/client";
import { useEqSpectrum } from "../hooks/use-eq-spectrum";
import {
  EQ_MAX_FREQUENCY_HZ,
  EQ_MAX_GAIN_DB,
  EQ_MAX_Q,
  EQ_MIN_FREQUENCY_HZ,
  EQ_MIN_GAIN_DB,
  EQ_MIN_Q,
  eqBandParameters,
  readEqBands,
  type EqBandEdit,
  type EqBandKey,
} from "../utils/eq";
import {
  EffectKnob,
  effectToggleClassName,
  formatFrequencyHz,
} from "./effect-controls";
import { EqGraph } from "./eq-graph";

interface EqControlsProps {
  readonly slot: number;
  readonly index: number;
  readonly insert: ControlFxInsert;
  readonly active: boolean;
  readonly readSpectrum?: (
    slot: number,
    index: number,
  ) => Promise<ControlFxSpectrumState>;
  readonly onUpdate?: (update: ControlFxInsertUpdate) => void;
}

export function EqControls({
  slot,
  index,
  insert,
  active,
  readSpectrum,
  onUpdate,
}: EqControlsProps): ReactElement {
  const [selectedKey, setSelectedKey] = useState<EqBandKey>("low");
  const bands = useMemo(
    () => readEqBands(insert.parameters),
    [insert.parameters],
  );
  const selectedIndex = Math.max(
    0,
    bands.findIndex((band) => band.key === selectedKey),
  );
  const selectedBand = bands[selectedIndex] ?? bands[0];
  const spectrum = useEqSpectrum(slot, index, active, readSpectrum);
  const enabledCount = bands.filter((band) => band.enabled).length;
  const baseId = `eq-${String(insert.index)}`;

  const updateParameters = (parameters: Record<string, number>): void => {
    onUpdate?.({ parameters });
  };

  const updateBand = (bandIndex: number, edit: EqBandEdit): void => {
    const band = bands[bandIndex];

    if (band === undefined) return;

    updateParameters(eqBandParameters(band.key, edit));
  };

  return (
    <section
      className="mt-[2px] pt-[2px] [border-top:1px_solid_var(--ab-line)] instrument__eq"
      data-testid="fx-eq"
    >
      <div
        className="flex h-[18px] items-center justify-between gap-[4px] text-[var(--ab-muted)] text-[10px] font-semibold [list-style:none] select-none [&::-webkit-details-marker]:hidden [&::before]:content-['▾'] [&::before]:text-[var(--ab-muted)] [&::before]:text-[9px] instrument__eq-summary"
        title="EQ controls"
      >
        <span>EQ controls</span>
        <span className="text-[var(--ab-text-bright)] [font-family:var(--ih-mono)] text-[9px] tracking-[0.02em] instrument__eq-summary-state">
          {String(enabledCount)} / 3 bands
        </span>
      </div>

      <div className="mt-[3px] flex flex-col gap-[5px] instrument__eq-body">
        <EqGraph
          bands={bands}
          selectedIndex={selectedIndex}
          spectrum={spectrum}
          onSelectBand={(bandIndex) => {
            const band = bands[bandIndex];

            if (band !== undefined) setSelectedKey(band.key);
          }}
          onBandChange={updateBand}
        />

        <div
          className="flex items-center gap-[3px]"
          role="tablist"
          aria-label="EQ bands"
        >
          {bands.map((band, bandIndex) => {
            const selected = bandIndex === selectedIndex;

            return (
              <button
                key={band.key}
                type="button"
                role="tab"
                aria-selected={selected}
                className={`flex h-[20px] min-w-[0] flex-auto items-center justify-center gap-[4px] px-[4px] [border:1px_solid_var(--ab-line)] [background:var(--ab-stage)] text-[9px] font-semibold uppercase tracking-[0.04em] [touch-action:manipulation] [&:hover]:[border-color:var(--ab-line-soft)] [&:hover]:text-[var(--ab-text-bright)] instrument__eq-tab${selected ? " [border-color:var(--ab-orange)] [background:var(--ab-orange-soft)] text-[var(--ab-text-bright)] instrument__eq-tab--selected" : " text-[var(--ab-muted)]"}${band.enabled ? "" : " opacity-[0.55]"}`}
                data-testid={`fx-eq-tab-${band.key}`}
                data-enabled={band.enabled ? "true" : "false"}
                data-help={`Select the ${band.label.toLowerCase()} EQ band.`}
                title={`${band.label} band`}
                onClick={() => {
                  setSelectedKey(band.key);
                }}
              >
                <span
                  className={`grid h-[13px] w-[13px] flex-none place-items-center rounded-full text-[8px] font-bold leading-none ${band.enabled ? "[background:var(--ab-orange)] text-[var(--ab-deep)]" : "[background:var(--ab-dim)] text-[var(--ab-deep)]"}`}
                  aria-hidden="true"
                >
                  {String(bandIndex + 1)}
                </span>
                <span className="truncate">{band.label}</span>
              </button>
            );
          })}
        </div>

        {selectedBand === undefined ? null : (
          <div
            className="flex items-start gap-[4px]"
            data-testid="fx-eq-band-controls"
            data-band={selectedBand.key}
          >
            <EffectKnob
              id={`${baseId}-${selectedBand.key}-frequency`}
              label="Freq"
              min={EQ_MIN_FREQUENCY_HZ}
              max={EQ_MAX_FREQUENCY_HZ}
              step={1}
              scale="log"
              value={selectedBand.frequencyHz}
              display={formatFrequencyHz(selectedBand.frequencyHz)}
              testId={`fx-eq-${selectedBand.key}-frequency`}
              help={`Set the ${selectedBand.label.toLowerCase()} band frequency in hertz.`}
              onChange={(value) => {
                updateBand(selectedIndex, { frequencyHz: value });
              }}
            />
            <EffectKnob
              id={`${baseId}-${selectedBand.key}-gain`}
              label="Gain"
              min={EQ_MIN_GAIN_DB}
              max={EQ_MAX_GAIN_DB}
              step={0.5}
              value={selectedBand.gainDb}
              display={`${selectedBand.gainDb > 0 ? "+" : ""}${selectedBand.gainDb.toFixed(1)} dB`}
              testId={`fx-eq-${selectedBand.key}-gain`}
              help={`Set the ${selectedBand.label.toLowerCase()} band gain in decibels.`}
              onChange={(value) => {
                updateBand(selectedIndex, { gainDb: value });
              }}
            />
            <EffectKnob
              id={`${baseId}-${selectedBand.key}-q`}
              label="Q"
              min={EQ_MIN_Q}
              max={EQ_MAX_Q}
              step={0.05}
              value={selectedBand.q}
              display={selectedBand.q.toFixed(2)}
              testId={`fx-eq-${selectedBand.key}-q`}
              help={`Set the ${selectedBand.label.toLowerCase()} band bandwidth Q.`}
              onChange={(value) => {
                updateBand(selectedIndex, { q: value });
              }}
            />
            <button
              className={`${effectToggleClassName(selectedBand.enabled)} mt-[16px] min-w-[40px] flex-none px-[6px]`}
              type="button"
              aria-pressed={selectedBand.enabled}
              aria-label={`${selectedBand.label} band ${selectedBand.enabled ? "enabled" : "disabled"}`}
              data-testid={`fx-eq-${selectedBand.key}-enabled`}
              data-help={`${selectedBand.enabled ? "Disable" : "Enable"} the ${selectedBand.label.toLowerCase()} EQ band.`}
              title={`${selectedBand.label} band ${selectedBand.enabled ? "on" : "off"}`}
              onClick={() => {
                updateBand(selectedIndex, {
                  enabled: !selectedBand.enabled,
                });
              }}
            >
              {selectedBand.enabled ? "On" : "Off"}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
