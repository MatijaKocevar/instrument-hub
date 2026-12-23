import type { ReactElement } from "react";

import { AB_BUTTON, AB_SELECT, cx } from "../../../../../ui";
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
      className="inline-flex min-w-[0] items-center gap-[4px] border-r border-[var(--ab-line)] pr-[6px] last:border-r-0 last:pr-0 midi-piano-roll__tool-group"
      role="group"
      aria-label="Quantize notes"
    >
      <span className="text-[9px] font-bold uppercase tracking-[0.06em] text-[var(--ab-muted)] whitespace-nowrap midi-piano-roll__tool-label">
        Quantize
      </span>
      <select
        className={cx(AB_SELECT, "midi-piano-roll__select")}
        data-testid="piano-roll-quantize-grid"
        data-help="Choose the grid resolution used when quantizing note starts."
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
      <label className="inline-flex items-center gap-[3px] text-[10px] text-[var(--ab-text)] whitespace-nowrap cursor-pointer [&_input]:m-0 [&_input]:h-[12px] [&_input]:w-[12px] [&_input]:[accent-color:var(--ab-orange)] [&_input:disabled]:cursor-not-allowed midi-piano-roll__check">
        <input
          type="checkbox"
          data-testid="piano-roll-quantize-durations"
          data-help="Also quantize note durations when applying quantize."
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
        className={cx(AB_BUTTON, "midi-piano-roll__button")}
        data-testid="piano-roll-quantize-apply"
        data-help="Quantize note starts to the selected grid; durations are included when enabled."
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
