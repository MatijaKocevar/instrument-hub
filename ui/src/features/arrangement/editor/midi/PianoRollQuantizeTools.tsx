import type { ReactElement } from "react";

import type { QuantizeOption } from "./midiRollGeometry";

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
      className="midi-piano-roll__tool-group"
      role="group"
      aria-label="Quantize notes"
    >
      <span className="midi-piano-roll__tool-label">Quantize</span>
      <select
        className="midi-piano-roll__select"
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
      <label className="midi-piano-roll__check">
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
        className="midi-piano-roll__button"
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
