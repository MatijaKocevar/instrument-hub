import type { ReactElement } from "react";

import type {
  ControlFxInsert,
  ControlFxInsertUpdate,
} from "../../../api/client";
import {
  EffectKnob,
  clampParameter,
  effectToggleClassName,
  formatFrequencyHz,
  formatMilliseconds,
} from "./effect-controls";

interface DelayControlsProps {
  readonly insert: ControlFxInsert;
  readonly onUpdate?: (update: ControlFxInsertUpdate) => void;
}

const DIVISIONS = [
  { value: 0, label: "Whole (1/1)" },
  { value: 1, label: "Half (1/2)" },
  { value: 2, label: "Quarter (1/4)" },
  { value: 3, label: "Eighth (1/8)" },
  { value: 4, label: "Sixteenth (1/16)" },
  { value: 5, label: "1/32" },
  { value: 6, label: "Dotted 1/4" },
  { value: 7, label: "Dotted 1/8" },
  { value: 8, label: "Triplet 1/4" },
  { value: 9, label: "Triplet 1/8" },
] as const;

export function DelayControls({
  insert,
  onUpdate,
}: DelayControlsProps): ReactElement {
  const tempoSync = (insert.parameters.tempoSync ?? 1) >= 0.5;
  const division = Math.round(
    clampParameter(insert.parameters.division, 0, 9, 2),
  );
  const timeMs = clampParameter(insert.parameters.timeMs, 1, 8000, 250);
  const feedback = clampParameter(insert.parameters.feedback, 0, 0.95, 0.35);
  const dampingHz = clampParameter(
    insert.parameters.dampingHz,
    200,
    20000,
    12000,
  );
  const baseId = `delay-${String(insert.index)}`;
  const divisionLabel =
    DIVISIONS.find((candidate) => candidate.value === division)?.label ??
    "Quarter (1/4)";

  const updateParameters = (parameters: Record<string, number>): void => {
    onUpdate?.({ parameters });
  };

  return (
    <section
      className="mt-[2px] pt-[2px] [border-top:1px_solid_var(--ab-line)] instrument__delay"
      data-testid="fx-delay"
    >
      <div
        className="flex h-[18px] items-center justify-between gap-[4px] text-[var(--ab-muted)] text-[10px] font-semibold [list-style:none] select-none [&::-webkit-details-marker]:hidden [&::before]:content-['▾'] [&::before]:text-[var(--ab-muted)] [&::before]:text-[9px] instrument__delay-summary"
        title="Delay controls"
      >
        <span>Delay controls</span>
        <span className="text-[var(--ab-text-bright)] [font-family:var(--ih-mono)] text-[9px] tracking-[0.02em] instrument__delay-summary-state">
          {tempoSync ? divisionLabel : formatMilliseconds(timeMs)}
        </span>
      </div>

      <div className="mt-[3px] flex flex-col gap-[4px] instrument__delay-body">
        <div className="flex items-center gap-[4px]">
          <button
            className={`${effectToggleClassName(tempoSync)} min-w-[54px] flex-none px-[5px]`}
            type="button"
            aria-pressed={tempoSync}
            data-testid="fx-delay-sync"
            data-help={
              tempoSync
                ? "Disable tempo sync to set the delay time in milliseconds."
                : "Enable tempo sync to lock the delay to the transport tempo."
            }
            title={tempoSync ? "Disable tempo sync" : "Enable tempo sync"}
            onClick={() => {
              updateParameters({ tempoSync: tempoSync ? 0 : 1 });
            }}
          >
            Sync {tempoSync ? "On" : "Off"}
          </button>
          <select
            className="h-[20px] min-w-0 flex-auto px-[4px] [border:1px_solid_var(--ab-line)] [background:var(--ab-deep)] text-[var(--ab-text)] [font:inherit] text-[10px] [&:hover:not(:disabled)]:[border-color:var(--ab-line-soft)] [&:disabled]:opacity-[0.45] instrument__delay-select"
            value={String(division)}
            disabled={!tempoSync}
            aria-label="Delay division"
            data-testid="fx-delay-division"
            data-help="Choose the tempo-synced delay note value."
            title="Delay division"
            onChange={(event) => {
              updateParameters({
                division: Number(event.currentTarget.value),
              });
            }}
          >
            {DIVISIONS.map((candidate) => (
              <option key={candidate.value} value={String(candidate.value)}>
                {candidate.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-start gap-[6px]">
          <EffectKnob
            id={`${baseId}-time`}
            label="Time"
            min={1}
            max={8000}
            step={1}
            value={timeMs}
            display={formatMilliseconds(timeMs)}
            testId="fx-delay-time"
            help="Set the delay time in milliseconds when tempo sync is off."
            disabled={tempoSync}
            onChange={(value) => {
              updateParameters({ timeMs: value });
            }}
          />
          <EffectKnob
            id={`${baseId}-feedback`}
            label="Feedback"
            min={0}
            max={0.95}
            step={0.01}
            value={feedback}
            display={`${String(Math.round(feedback * 100))}%`}
            testId="fx-delay-feedback"
            help="Set how much delayed signal is fed back into the delay."
            onChange={(value) => {
              updateParameters({ feedback: value });
            }}
          />
          <EffectKnob
            id={`${baseId}-damping`}
            label="Damping"
            min={200}
            max={20000}
            step={100}
            value={dampingHz}
            display={formatFrequencyHz(dampingHz)}
            testId="fx-delay-damping"
            help="Set the high-frequency damping cutoff in hertz."
            onChange={(value) => {
              updateParameters({ dampingHz: value });
            }}
          />
        </div>
      </div>
    </section>
  );
}
