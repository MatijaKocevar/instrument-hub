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
      className="inline-flex items-center gap-[3px] min-w-[0] p-[2px_4px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-inset)] arrangement-options"
      role="group"
      aria-label="Metronome and count-in"
    >
      <button
        type="button"
        className={`inline-flex items-center justify-center gap-[4px] min-w-[30px] min-h-[28px] p-[2px_7px] [border:1px_solid_transparent] rounded-[4px] [background:transparent] text-[var(--ih-text)] [font:inherit] text-[12px] font-semibold leading-[1] cursor-pointer [&:hover:not(:disabled)]:[border-color:var(--ih-border-strong)] [&:hover:not(:disabled)]:[background:var(--ih-panel-hover)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:outline-offset-[1px] [&:disabled]:opacity-[0.38] [&:disabled]:cursor-default transport-button p-[2px_8px] text-[11px] font-medium transport-button--text${metronome ? " [border-color:var(--ih-accent)] [background:var(--ih-accent-soft)] text-[var(--ih-accent-bright)] transport-button--active" : ""}`}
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
      <label className="inline-flex items-center gap-[4px] arrangement-countin">
        <span className="text-[var(--ih-muted)] text-[10px] whitespace-nowrap arrangement-countin__label">
          Count-in
        </span>
        <select
          className="min-h-[26px] p-[1px_4px] [border:1px_solid_var(--ih-border)] rounded-[4px] [background:var(--ih-panel)] text-[var(--ih-text)] [font:inherit] text-[11px] cursor-pointer [&:hover:not(:disabled)]:[border-color:var(--ih-border-strong)] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:-outline-offset-[1px] [&:disabled]:opacity-[0.5] [&:disabled]:cursor-default [&_option]:[background:var(--ih-panel)] [&_option]:text-[var(--ih-text)] arrangement-select"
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
