import type { ReactElement } from "react";

import type {
  ControlFxInsert,
  ControlFxInsertUpdate,
} from "../../../api/client";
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
  onChange,
}: DriveSliderProps): ReactElement {
  return (
    <label
      className="grid grid-cols-[48px_minmax(0,_1fr)_46px] items-center gap-[var(--ih-space-1)] instrument__drive-row"
      htmlFor={id}
    >
      <span className="text-[var(--ih-muted)] text-[12px] instrument__drive-label">
        {label}
      </span>
      <input
        id={id}
        className="w-[100%] [accent-color:var(--ih-accent)] [touch-action:manipulation] instrument__drive-fader"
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
      <output className="text-[var(--ih-text-bright)] [font-family:var(--ih-mono)] text-[11px] [font-variant-numeric:tabular-nums] text-right instrument__drive-value">
        {display}
      </output>
    </label>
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
      className="mt-[var(--ih-space-1)] pt-[var(--ih-space-1)] [border-top:1px_solid_var(--ih-border)] instrument__drive"
      data-testid="fx-drive"
      ref={detailsRef}
    >
      <summary className="flex items-center justify-between gap-[var(--ih-space-1)] text-[var(--ih-muted)] cursor-pointer text-[12px] font-semibold [list-style:none] select-none [&::-webkit-details-marker]:hidden [&::before]:content-['▸'] [&::before]:text-[var(--ih-muted)] [&::before]:text-[10px] [.instrument\_\_drive[open]_&::before]:content-['▾'] [&_>span:first-of-type]:mr-[auto] instrument__drive-summary">
        <span>Drive controls</span>
        <span className="text-[var(--ih-text-bright)] [font-family:var(--ih-mono)] text-[11px] tracking-[0.04em] uppercase instrument__drive-summary-model">
          {preset.label}
        </span>
      </summary>

      <div className="flex flex-col gap-[6px] mt-[var(--ih-space-2)] instrument__drive-body">
        <label
          className="grid grid-cols-[48px_minmax(0,_1fr)_46px] items-center gap-[var(--ih-space-1)] instrument__drive-row grid-cols-[48px_minmax(0,_1fr)] instrument__drive-row--model"
          htmlFor={`${baseId}-preset`}
        >
          <span className="text-[var(--ih-muted)] text-[12px] instrument__drive-label">
            Preset
          </span>
          <select
            id={`${baseId}-preset`}
            className="w-[100%] min-h-[30px] p-[2px_6px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-inset)] text-[var(--ih-text)] [font:inherit] text-[12px] instrument__drive-select"
            value={String(preset.model)}
            data-testid="fx-drive-preset"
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
          onChange={(value) => {
            updateParameters({ levelDb: value });
          }}
        />

        <button
          className={`min-h-[44px] min-w-[44px] p-[4px_10px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] [background:var(--ih-panel-raised)] text-[var(--ih-text)] [font:inherit] text-[13px] cursor-pointer [touch-action:manipulation] [&:hover:not(:disabled)]:[border-color:var(--ih-border-strong)] [&:hover:not(:disabled)]:[background:var(--ih-panel-hover)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] instrument__toggle min-h-[36px] min-w-[40px] p-[2px_6px] text-[12px] [.instrument\\_\\_insert-actions_&]:min-w-[38px] instrument__toggle--small w-[100%] mt-[2px] instrument__drive-cab${cab ? " [border-color:var(--ih-accent)] [background:var(--ih-accent)] text-[var(--ih-on-accent)] [&:hover:not(:disabled)]:[border-color:var(--ih-accent-bright)] [&:hover:not(:disabled)]:[background:var(--ih-accent-bright)] [&:hover:not(:disabled)]:text-[var(--ih-on-accent)] instrument__toggle--on" : ""}`}
          type="button"
          aria-pressed={cab}
          data-testid="fx-drive-cab"
          data-cab={cab ? "true" : "false"}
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
