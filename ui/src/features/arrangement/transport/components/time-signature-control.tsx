import type { ReactElement } from "react";

interface TimeSignatureControlProps {
  readonly numerator: number;
  readonly denominator: number;
  readonly disabled: boolean;
  readonly onChange: (numerator: number, denominator: number) => void;
}

const NUMERATORS = Array.from({ length: 32 }, (_, index) => index + 1);
const DENOMINATORS = [1, 2, 4, 8, 16, 32];

const SELECT_CLASS =
  "h-[22px] min-w-[0] border border-[var(--ab-line)] bg-[var(--ab-deep)] px-[2px] text-[10px] text-[var(--ab-text)] outline-none hover:border-[var(--ab-line-soft)] focus-visible:border-[var(--ab-orange)] disabled:cursor-default disabled:opacity-45 [&_option]:bg-[var(--ab-row)] [&_option]:text-[var(--ab-text)] arrangement-select";

export function TimeSignatureControl({
  numerator,
  denominator,
  disabled,
  onChange,
}: TimeSignatureControlProps): ReactElement {
  return (
    <div
      className="inline-flex h-[22px] items-center gap-[1px] min-w-[0] arrangement-timesig"
      role="group"
      aria-label="Time signature"
      title="Time signature"
    >
      <select
        className={SELECT_CLASS}
        data-testid="arrangement-timesig-num"
        aria-label="Time signature numerator"
        data-help="Choose the number of beats in each bar."
        value={numerator}
        disabled={disabled}
        onChange={(event) => {
          onChange(Number(event.currentTarget.value), denominator);
        }}
      >
        {NUMERATORS.map((value) => (
          <option key={value} value={value}>
            {value}
          </option>
        ))}
      </select>
      <span
        className="text-[var(--ab-muted)] text-[10px] arrangement-timesig__slash"
        aria-hidden="true"
      >
        /
      </span>
      <select
        className={SELECT_CLASS}
        data-testid="arrangement-timesig-den"
        aria-label="Time signature denominator"
        data-help="Choose the note value that counts as one beat."
        value={denominator}
        disabled={disabled}
        onChange={(event) => {
          onChange(numerator, Number(event.currentTarget.value));
        }}
      >
        {DENOMINATORS.map((value) => (
          <option key={value} value={value}>
            {value}
          </option>
        ))}
      </select>
    </div>
  );
}
