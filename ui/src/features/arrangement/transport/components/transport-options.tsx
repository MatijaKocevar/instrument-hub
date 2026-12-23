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
      className="inline-flex h-[22px] items-center gap-[3px] min-w-[0] arrangement-options"
      role="group"
      aria-label="Metronome and count-in"
    >
      <button
        type="button"
        className={`inline-flex h-[22px] items-center justify-center gap-[3px] border border-transparent bg-transparent px-[4px] text-[10px] font-medium leading-none text-[var(--ab-text)] hover:bg-[var(--ab-hover)] hover:text-[var(--ab-text-bright)] disabled:cursor-default disabled:opacity-35 transport-button transport-button--text${metronome ? " !border-[#c57d1c] !bg-[var(--ab-orange)] !text-[#191919] hover:!bg-[var(--ab-orange-bright)] hover:!text-[#191919] transport-button--active" : ""}`}
        data-testid="arrangement-metronome-toggle"
        aria-label="Toggle metronome"
        aria-pressed={metronome}
        title="Metronome click on/off"
        data-help="Toggle the metronome click while playing or recording."
        disabled={disabled}
        onClick={onToggleMetronome}
      >
        <span aria-hidden="true">♩</span>
        <span>Click</span>
      </button>
      <label className="inline-flex items-center gap-[3px] arrangement-countin">
        <span className="text-[var(--ab-muted)] text-[9px] whitespace-nowrap max-[1300px]:hidden arrangement-countin__label">
          Count-in
        </span>
        <select
          className="h-[22px] min-w-[0] border border-[var(--ab-line)] bg-[var(--ab-deep)] px-[2px] text-[10px] text-[var(--ab-text)] outline-none hover:border-[var(--ab-line-soft)] focus-visible:border-[var(--ab-orange)] disabled:cursor-default disabled:opacity-45 [&_option]:bg-[var(--ab-row)] [&_option]:text-[var(--ab-text)] arrangement-select"
          data-testid="arrangement-countin-select"
          aria-label="Count-in bars"
          data-help="Choose how many bars count in before recording starts."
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
