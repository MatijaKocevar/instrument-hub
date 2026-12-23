import type { ReactElement } from "react";

import type {
  ControlFxInsert,
  ControlFxInsertUpdate,
} from "../../../api/client";
import { ChorusSlider } from "./chorus-slider";

const DEFAULTS = {
  rateHz: 0.6,
  depth: 0.45,
  delayMs: 12,
  feedback: 0.15,
  stereoWidth: 0.5,
} as const;

interface ChorusControlsProps {
  readonly insert: ControlFxInsert;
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

export function ChorusControls({
  insert,
  onUpdate,
}: ChorusControlsProps): ReactElement {
  const rateHz = clampNumber(
    insert.parameters.rateHz,
    0.05,
    8,
    DEFAULTS.rateHz,
  );
  const depth = clampNumber(insert.parameters.depth, 0, 1, DEFAULTS.depth);
  const delayMs = clampNumber(
    insert.parameters.delayMs,
    1,
    40,
    DEFAULTS.delayMs,
  );
  const feedback = clampNumber(
    insert.parameters.feedback,
    0,
    0.9,
    DEFAULTS.feedback,
  );
  const stereoWidth = clampNumber(
    insert.parameters.stereoWidth,
    0,
    1,
    DEFAULTS.stereoWidth,
  );
  const mix = clampNumber(insert.wet, 0, 1, 1);
  const baseId = `chorus-${String(insert.index)}`;

  const updateParameters = (parameters: Record<string, number>): void => {
    onUpdate?.({ parameters });
  };

  return (
    <details
      open
      className="mt-[2px] pt-[2px] [border-top:1px_solid_var(--ab-line)] instrument__chorus"
      data-testid="fx-chorus"
      data-rate={rateHz.toFixed(2)}
      data-depth={depth.toFixed(2)}
      data-delay={delayMs.toFixed(1)}
      data-feedback={feedback.toFixed(2)}
      data-width={stereoWidth.toFixed(2)}
      data-mix={mix.toFixed(2)}
    >
      <summary
        className="flex h-[18px] items-center justify-between gap-[4px] text-[var(--ab-muted)] cursor-pointer text-[10px] font-semibold [list-style:none] select-none [&::-webkit-details-marker]:hidden [&::before]:content-['▾'] [&::before]:text-[var(--ab-muted)] [&::before]:text-[9px] instrument__chorus-summary"
        data-help="Show or hide the chorus controls."
        title="Chorus controls"
      >
        <span>Chorus controls</span>
        <span className="text-[var(--ab-text-bright)] [font-family:var(--ih-mono)] text-[9px] tracking-[0.02em] instrument__chorus-summary-state">
          {insert.bypassed ? "Bypassed" : "Active"}
        </span>
      </summary>

      <div className="mt-[3px] flex flex-wrap items-start gap-x-[6px] gap-y-[4px] instrument__chorus-body">
        <ChorusSlider
          id={`${baseId}-rate`}
          label="Rate"
          min={0.05}
          max={8}
          step={0.01}
          value={rateHz}
          display={`${rateHz.toFixed(2)} Hz`}
          testId="fx-chorus-rate"
          help="Set the chorus modulation rate in hertz."
          onChange={(value) => {
            updateParameters({ rateHz: value });
          }}
        />

        <ChorusSlider
          id={`${baseId}-depth`}
          label="Depth"
          min={0}
          max={1}
          step={0.01}
          value={depth}
          display={`${String(Math.round(depth * 100))}%`}
          testId="fx-chorus-depth"
          help="Set the chorus modulation depth."
          onChange={(value) => {
            updateParameters({ depth: value });
          }}
        />

        <ChorusSlider
          id={`${baseId}-delay`}
          label="Delay"
          min={1}
          max={40}
          step={0.5}
          value={delayMs}
          display={`${delayMs.toFixed(1)} ms`}
          testId="fx-chorus-delay"
          help="Set the chorus delay time in milliseconds."
          onChange={(value) => {
            updateParameters({ delayMs: value });
          }}
        />

        <ChorusSlider
          id={`${baseId}-width`}
          label="Width"
          min={0}
          max={1}
          step={0.01}
          value={stereoWidth}
          display={`${String(Math.round(stereoWidth * 100))}%`}
          testId="fx-chorus-width"
          help="Set the stereo width of the chorus."
          onChange={(value) => {
            updateParameters({ stereoWidth: value });
          }}
        />

        <ChorusSlider
          id={`${baseId}-feedback`}
          label="Feedback"
          min={0}
          max={0.9}
          step={0.01}
          value={feedback}
          display={`${String(Math.round(feedback * 100))}%`}
          testId="fx-chorus-feedback"
          help="Set the chorus feedback amount."
          onChange={(value) => {
            updateParameters({ feedback: value });
          }}
        />

        <ChorusSlider
          id={`${baseId}-mix`}
          label="Mix"
          min={0}
          max={1}
          step={0.01}
          value={mix}
          display={`${String(Math.round(mix * 100))}% wet`}
          testId="fx-chorus-mix"
          help="Set how much wet chorus signal is mixed in."
          onChange={(value) => {
            onUpdate?.({ wet: value });
          }}
        />
      </div>
    </details>
  );
}
