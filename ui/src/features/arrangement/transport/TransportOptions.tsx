import type { ReactElement } from "react";

interface TransportOptionsProps {
  readonly metronome: boolean;
  readonly countInBars: number;
  readonly disabled: boolean;
  readonly onToggleMetronome: () => void;
  readonly onCountInChange: (bars: number) => void;
}

const COUNT_IN_OPTIONS = [0, 1, 2, 4, 8];

export function TransportOptions({
  metronome,
  countInBars,
  disabled,
  onToggleMetronome,
  onCountInChange,
}: TransportOptionsProps): ReactElement {
  const options = COUNT_IN_OPTIONS.includes(countInBars)
    ? COUNT_IN_OPTIONS
    : [...COUNT_IN_OPTIONS, countInBars].sort((left, right) => left - right);

  return (
    <div
      className="arrangement-options"
      role="group"
      aria-label="Metronome and count-in"
    >
      <button
        type="button"
        className={`transport-button transport-button--text${metronome ? " transport-button--active" : ""}`}
        data-testid="arrangement-metronome-toggle"
        aria-label="Toggle metronome"
        aria-pressed={metronome}
        title="Metronome click on/off"
        disabled={disabled}
        onClick={onToggleMetronome}
      >
        <span aria-hidden="true">♩</span>
        <span>Click</span>
      </button>
      <label className="arrangement-countin">
        <span className="arrangement-countin__label">Count-in</span>
        <select
          className="arrangement-select"
          data-testid="arrangement-countin-select"
          aria-label="Count-in bars"
          value={countInBars}
          disabled={disabled}
          onChange={(event) => {
            onCountInChange(Number(event.currentTarget.value));
          }}
        >
          {options.map((value) => (
            <option key={value} value={value}>
              {value === 0
                ? "Off"
                : `${String(value)} bar${value === 1 ? "" : "s"}`}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
