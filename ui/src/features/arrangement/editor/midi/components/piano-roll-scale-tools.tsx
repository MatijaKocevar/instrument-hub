import type { ReactElement } from "react";

import { AB_SELECT, cx } from "../../../../../ui";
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

const SELECT_CLASS = cx(AB_SELECT, "midi-piano-roll__select");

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
      className="inline-flex min-w-[0] items-center gap-[4px] border-r border-[var(--ab-line)] pr-[6px] last:border-r-0 last:pr-0 midi-piano-roll__tool-group"
      role="group"
      aria-label="Scale highlighting"
      title={`${scaleRootLabel(root)} ${scaleModeLabel(mode)} scale highlighting`}
    >
      <span className="text-[9px] font-bold uppercase tracking-[0.06em] text-[var(--ab-muted)] whitespace-nowrap midi-piano-roll__tool-label">
        Scale
      </span>
      <label className="inline-flex items-center gap-[3px] text-[10px] text-[var(--ab-text)] whitespace-nowrap cursor-pointer [&_input]:m-0 [&_input]:h-[12px] [&_input]:w-[12px] [&_input]:[accent-color:var(--ab-orange)] midi-piano-roll__check">
        <input
          type="checkbox"
          data-testid="piano-roll-scale-toggle"
          data-help="Toggle scale highlighting for the piano roll rows."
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
        data-help="Choose the root note used for scale highlighting."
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
        data-help="Choose the scale mode used for scale highlighting."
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
