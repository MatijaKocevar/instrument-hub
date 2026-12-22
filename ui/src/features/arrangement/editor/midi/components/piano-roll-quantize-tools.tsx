import type { ReactElement } from "react";

import type { QuantizeOption } from "../utils/midi-roll-geometry";

interface PianoRollQuantizeToolsProps {
  readonly editingLocked: boolean;
  readonly options: readonly QuantizeOption[];
  readonly grid: number;
  readonly durations: boolean;
  readonly busy: boolean;
  readonly notesCount: number;
  readonly onGridChange: (ticks: number) => void;
  readonly onDurationsChange: (enabled: boolean) => void;
  readonly onApply: () => void;
}

export function PianoRollQuantizeTools({
  editingLocked,
  options,
  grid,
  durations,
  busy,
  notesCount,
  onGridChange,
  onDurationsChange,
  onApply,
}: PianoRollQuantizeToolsProps): ReactElement {
  const selectOptions = options.some((option) => option.ticks === grid)
    ? options
    : [...options, { label: `${String(grid)} ticks`, ticks: grid }];

  return (
    <div
      className="inline-flex items-center gap-[4px] min-w-[0] p-[2px_6px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-inset)] midi-piano-roll__tool-group"
      role="group"
      aria-label="Quantize notes"
    >
      <span className="text-[var(--ih-muted)] text-[9px] font-bold tracking-[0.06em] uppercase whitespace-nowrap midi-piano-roll__tool-label">
        Quantize
      </span>
      <select
        className="min-w-[0] h-[23px] p-[1px_4px] [border:1px_solid_var(--ih-border)] rounded-[4px] [background:var(--ih-panel)] text-[var(--ih-text-bright)] [font:inherit] text-[10px] cursor-pointer [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:-outline-offset-[1px] [&:disabled]:opacity-[0.5] [&:disabled]:cursor-not-allowed midi-piano-roll__select"
        data-testid="piano-roll-quantize-grid"
        aria-label="Quantize grid resolution"
        value={grid}
        disabled={editingLocked}
        onChange={(event) => {
          onGridChange(Number(event.currentTarget.value));
        }}
      >
        {selectOptions.map((option) => (
          <option key={option.ticks} value={option.ticks}>
            {option.label}
          </option>
        ))}
      </select>
      <label className="inline-flex items-center gap-[3px] text-[var(--ih-text)] text-[10px] whitespace-nowrap cursor-pointer [&_input]:w-[13px] [&_input]:h-[13px] [&_input]:m-[0] [&_input]:[accent-color:var(--ih-accent)] [&_input:disabled]:cursor-not-allowed midi-piano-roll__check">
        <input
          type="checkbox"
          data-testid="piano-roll-quantize-durations"
          checked={durations}
          disabled={editingLocked}
          onChange={(event) => {
            onDurationsChange(event.currentTarget.checked);
          }}
        />
        <span>Durations</span>
      </label>
      <button
        type="button"
        className="min-h-[23px] p-[1px_7px] [border:1px_solid_var(--ih-border-strong)] rounded-[4px] [background:var(--ih-panel-raised)] text-[var(--ih-text)] [font:inherit] text-[10px] font-semibold cursor-pointer [&:hover:not(:disabled)]:[border-color:var(--ih-accent)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:outline-offset-[1px] [&:disabled]:opacity-[0.4] [&:disabled]:cursor-not-allowed midi-piano-roll__button"
        data-testid="piano-roll-quantize-apply"
        disabled={editingLocked || notesCount === 0 || busy}
        title={
          notesCount === 0
            ? "No notes to quantize"
            : `Quantize note starts to ${String(grid)} ticks`
        }
        onClick={onApply}
      >
        {busy ? "Quantizing…" : "Apply"}
      </button>
    </div>
  );
}
