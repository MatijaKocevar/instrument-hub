import type { ReactElement } from "react";

import type {
  ControlFxInsert,
  ControlFxInsertUpdate,
} from "../../../api/client";
import {
  EffectKnob,
  clampParameter,
  formatMilliseconds,
} from "./effect-controls";

interface CompressorControlsProps {
  readonly insert: ControlFxInsert;
  readonly onUpdate?: (update: ControlFxInsertUpdate) => void;
}

export function CompressorControls({
  insert,
  onUpdate,
}: CompressorControlsProps): ReactElement {
  const thresholdDb = clampParameter(
    insert.parameters.thresholdDb,
    -60,
    0,
    -18,
  );
  const ratio = clampParameter(insert.parameters.ratio, 1, 20, 4);
  const attackMs = clampParameter(insert.parameters.attackMs, 0.1, 500, 10);
  const releaseMs = clampParameter(insert.parameters.releaseMs, 5, 5000, 100);
  const makeupDb = clampParameter(insert.parameters.makeupDb, -24, 24, 0);
  const baseId = `compressor-${String(insert.index)}`;

  const updateParameters = (parameters: Record<string, number>): void => {
    onUpdate?.({ parameters });
  };

  return (
    <section
      className="mt-[2px] pt-[2px] [border-top:1px_solid_var(--ab-line)] instrument__compressor"
      data-testid="fx-compressor"
    >
      <div
        className="flex h-[18px] items-center justify-between gap-[4px] text-[var(--ab-muted)] text-[10px] font-semibold [list-style:none] select-none [&::-webkit-details-marker]:hidden [&::before]:content-['▾'] [&::before]:text-[var(--ab-muted)] [&::before]:text-[9px] instrument__compressor-summary"
        title="Compressor controls"
      >
        <span>Compressor controls</span>
        <span className="text-[var(--ab-text-bright)] [font-family:var(--ih-mono)] text-[9px] tracking-[0.02em] instrument__compressor-summary-state">
          {ratio.toFixed(1)}:1
        </span>
      </div>

      <div className="mt-[3px] flex flex-wrap items-start gap-x-[6px] gap-y-[4px] instrument__compressor-body">
        <EffectKnob
          id={`${baseId}-threshold`}
          label="Thresh"
          min={-60}
          max={0}
          step={0.5}
          value={thresholdDb}
          display={`${thresholdDb.toFixed(1)} dB`}
          testId="fx-compressor-threshold"
          help="Set the compressor threshold in decibels."
          onChange={(value) => {
            updateParameters({ thresholdDb: value });
          }}
        />
        <EffectKnob
          id={`${baseId}-ratio`}
          label="Ratio"
          min={1}
          max={20}
          step={0.1}
          value={ratio}
          display={`${ratio.toFixed(1)}:1`}
          testId="fx-compressor-ratio"
          help="Set how strongly the compressor reduces signal above the threshold."
          onChange={(value) => {
            updateParameters({ ratio: value });
          }}
        />
        <EffectKnob
          id={`${baseId}-attack`}
          label="Attack"
          min={0.1}
          max={500}
          step={0.1}
          value={attackMs}
          display={formatMilliseconds(attackMs)}
          testId="fx-compressor-attack"
          help="Set how quickly the compressor responds to peaks in milliseconds."
          onChange={(value) => {
            updateParameters({ attackMs: value });
          }}
        />
        <EffectKnob
          id={`${baseId}-release`}
          label="Release"
          min={5}
          max={5000}
          step={1}
          value={releaseMs}
          display={formatMilliseconds(releaseMs)}
          testId="fx-compressor-release"
          help="Set how quickly the compressor releases gain reduction in milliseconds."
          onChange={(value) => {
            updateParameters({ releaseMs: value });
          }}
        />
        <EffectKnob
          id={`${baseId}-makeup`}
          label="Makeup"
          min={-24}
          max={24}
          step={0.5}
          value={makeupDb}
          display={`${makeupDb > 0 ? "+" : ""}${makeupDb.toFixed(1)} dB`}
          testId="fx-compressor-makeup"
          help="Set the compressor output makeup gain in decibels."
          onChange={(value) => {
            updateParameters({ makeupDb: value });
          }}
        />
      </div>
    </section>
  );
}
