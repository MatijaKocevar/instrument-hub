import type { ReactElement } from "react";

import {
  SCALE_MODES,
  SCALE_ROOT_OPTIONS,
  isScaleModeId,
  scaleModeLabel,
  scaleRootLabel,
  type ScaleModeId,
} from "../utils/midi-roll-scale";

interface PianoRollScaleToolsProps {
  readonly enabled: boolean;
  readonly root: number;
  readonly mode: ScaleModeId;
  readonly onEnabledChange: (enabled: boolean) => void;
  readonly onRootChange: (root: number) => void;
  readonly onModeChange: (mode: ScaleModeId) => void;
}

const SELECT_CLASS =
  "min-w-[0] h-[23px] p-[1px_4px] [border:1px_solid_var(--ih-border)] rounded-[4px] [background:var(--ih-panel)] text-[var(--ih-text-bright)] [font:inherit] text-[10px] cursor-pointer [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:-outline-offset-[1px] [&:disabled]:opacity-[0.5] [&:disabled]:cursor-not-allowed midi-piano-roll__select";

export function PianoRollScaleTools({
  enabled,
  root,
  mode,
  onEnabledChange,
  onRootChange,
  onModeChange,
}: PianoRollScaleToolsProps): ReactElement {
  return (
    <div
      className="inline-flex items-center gap-[4px] min-w-[0] p-[2px_6px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-inset)] midi-piano-roll__tool-group"
      role="group"
      aria-label="Scale highlighting"
      title={`${scaleRootLabel(root)} ${scaleModeLabel(mode)} scale highlighting`}
    >
      <span className="text-[var(--ih-muted)] text-[9px] font-bold tracking-[0.06em] uppercase whitespace-nowrap midi-piano-roll__tool-label">
        Scale
      </span>
      <label className="inline-flex items-center gap-[3px] text-[var(--ih-text)] text-[10px] whitespace-nowrap cursor-pointer [&_input]:w-[13px] [&_input]:h-[13px] [&_input]:m-[0] [&_input]:[accent-color:var(--ih-accent)] midi-piano-roll__check">
        <input
          type="checkbox"
          data-testid="piano-roll-scale-toggle"
          checked={enabled}
          onChange={(event) => {
            onEnabledChange(event.currentTarget.checked);
          }}
        />
        <span>{enabled ? "On" : "Off"}</span>
      </label>
      <select
        className={SELECT_CLASS}
        data-testid="piano-roll-scale-root"
        aria-label="Scale root note"
        value={root}
        disabled={!enabled}
        onChange={(event) => {
          onRootChange(Number(event.currentTarget.value));
        }}
      >
        {SCALE_ROOT_OPTIONS.map((option) => (
          <option key={option.pitchClass} value={option.pitchClass}>
            {option.label}
          </option>
        ))}
      </select>
      <select
        className={SELECT_CLASS}
        data-testid="piano-roll-scale-mode"
        aria-label="Scale mode"
        value={mode}
        disabled={!enabled}
        onChange={(event) => {
          const value = event.currentTarget.value;

          if (isScaleModeId(value)) onModeChange(value);
        }}
      >
        {SCALE_MODES.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
