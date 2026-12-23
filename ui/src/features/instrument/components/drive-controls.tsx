import type { ReactElement } from "react";

import type {
  ControlFxInsert,
  ControlFxInsertUpdate,
} from "../../../api/client";
import { AbKnob } from "../../../ui";
import {
  DRIVE_PRESETS,
  driveParametersForPreset,
  drivePresetForModel,
} from "../utils/drive";
import { useDismissableDetails } from "../hooks/use-dismissable-details";

interface DriveControlsProps {
  readonly insert: ControlFxInsert;
  readonly onUpdate?: (update: ControlFxInsertUpdate) => void;
}

interface DriveSliderProps {
  readonly id: string;
  readonly label: string;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly value: number;
  readonly display: string;
  readonly testId: string;
  readonly help: string;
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

function DriveSlider({
  id,
  label,
  min,
  max,
  step,
  value,
  display,
  testId,
  help,
  onChange,
}: DriveSliderProps): ReactElement {
  return (
    <AbKnob
      id={id}
      label={label}
      min={min}
      max={max}
      step={step}
      value={value}
      display={display}
      testId={testId}
      help={help}
      onChange={onChange}
      className="instrument__drive-knob"
    />
  );
}

export function DriveControls({
  insert,
  onUpdate,
}: DriveControlsProps): ReactElement {
  const preset = drivePresetForModel(insert.parameters.model ?? 0);
  const drive = clampNumber(insert.parameters.drive, 0, 1, preset.drive);
  const tone = clampNumber(insert.parameters.tone, 0, 1, preset.tone);
  const levelDb = clampNumber(
    insert.parameters.levelDb,
    -24,
    12,
    preset.levelDb,
  );
  const cab = (insert.parameters.cab ?? preset.cab) >= 0.5;
  const baseId = `drive-${String(insert.index)}`;
  const detailsRef = useDismissableDetails<HTMLDetailsElement>();

  const updateParameters = (parameters: Record<string, number>): void => {
    onUpdate?.({ parameters });
  };

  return (
    <details
      className="mt-[2px] pt-[2px] [border-top:1px_solid_var(--ab-line)] instrument__drive"
      data-testid="fx-drive"
      ref={detailsRef}
    >
      <summary
        className="flex h-[18px] items-center justify-between gap-[4px] text-[var(--ab-muted)] cursor-pointer text-[10px] font-semibold [list-style:none] select-none [&::-webkit-details-marker]:hidden [&::before]:content-['▸'] [&::before]:text-[var(--ab-muted)] [&::before]:text-[9px] [.instrument\_\_drive[open]_&::before]:content-['▾'] [&_>span:first-of-type]:mr-[auto] instrument__drive-summary"
        data-help="Show or hide the drive controls."
        title="Drive controls"
      >
        <span>Drive controls</span>
        <span className="text-[var(--ab-text-bright)] [font-family:var(--ih-mono)] text-[9px] tracking-[0.04em] uppercase instrument__drive-summary-model">
          {preset.label}
        </span>
      </summary>

      <div className="mt-[3px] flex flex-wrap items-start gap-x-[6px] gap-y-[4px] instrument__drive-body">
        <label
          className="grid h-[20px] w-full grid-cols-[40px_minmax(0,_1fr)] items-center gap-[3px] instrument__drive-row instrument__drive-row--model"
          htmlFor={`${baseId}-preset`}
        >
          <span className="text-[var(--ab-muted)] text-[9px] instrument__drive-label">
            Preset
          </span>
          <select
            id={`${baseId}-preset`}
            className="h-[20px] w-[100%] px-[4px] [border:1px_solid_var(--ab-line)] [background:var(--ab-deep)] text-[var(--ab-text)] [font:inherit] text-[10px] cursor-pointer [&:hover]:[border-color:var(--ab-line-soft)] instrument__drive-select"
            value={String(preset.model)}
            data-testid="fx-drive-preset"
            data-help="Choose the drive model preset."
            title="Preset"
            onChange={(event) => {
              const next = drivePresetForModel(
                Number(event.currentTarget.value),
              );

              onUpdate?.({
                name: next.label,
                parameters: driveParametersForPreset(next),
              });
            }}
          >
            {DRIVE_PRESETS.map((candidate) => (
              <option key={candidate.id} value={String(candidate.model)}>
                {candidate.label}
              </option>
            ))}
          </select>
        </label>

        <DriveSlider
          id={`${baseId}-drive`}
          label="Drive"
          min={0}
          max={1}
          step={0.01}
          value={drive}
          display={`${String(Math.round(drive * 100))}%`}
          testId="fx-drive-amount"
          help="Set the amount of drive."
          onChange={(value) => {
            updateParameters({ drive: value });
          }}
        />

        <DriveSlider
          id={`${baseId}-tone`}
          label="Tone"
          min={0}
          max={1}
          step={0.01}
          value={tone}
          display={`${String(Math.round(tone * 100))}%`}
          testId="fx-drive-tone"
          help="Set the tone brightness of the drive."
          onChange={(value) => {
            updateParameters({ tone: value });
          }}
        />

        <DriveSlider
          id={`${baseId}-level`}
          label="Level"
          min={-24}
          max={12}
          step={0.5}
          value={levelDb}
          display={`${levelDb.toFixed(1)} dB`}
          testId="fx-drive-level"
          help="Set the drive output level in decibels."
          onChange={(value) => {
            updateParameters({ levelDb: value });
          }}
        />

        <button
          className={`h-[20px] w-full [border:1px_solid_var(--ab-line)] [background:var(--ab-stage)] text-[var(--ab-muted)] [font:inherit] text-[9px] font-semibold uppercase leading-none cursor-pointer [touch-action:manipulation] [&:hover:not(:disabled)]:[border-color:var(--ab-line-soft)] [&:hover:not(:disabled)]:text-[var(--ab-text-bright)] instrument__toggle instrument__toggle--small instrument__drive-cab${cab ? " [border-color:var(--ab-orange)] [background:var(--ab-orange)] text-[var(--ab-on-accent)] [&:hover:not(:disabled)]:[border-color:var(--ab-orange-bright)] [&:hover:not(:disabled)]:[background:var(--ab-orange-bright)] [&:hover:not(:disabled)]:text-[var(--ab-on-accent)] instrument__toggle--on" : ""}`}
          type="button"
          aria-pressed={cab}
          data-testid="fx-drive-cab"
          data-cab={cab ? "true" : "false"}
          data-help="Toggle cabinet simulation for the drive."
          title="Cabinet simulation"
          onClick={() => {
            updateParameters({ cab: cab ? 0 : 1 });
          }}
        >
          Cab {cab ? "On" : "Off"}
        </button>
      </div>
    </details>
  );
}
