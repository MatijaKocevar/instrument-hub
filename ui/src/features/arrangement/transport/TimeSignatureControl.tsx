import type { ReactElement } from "react";

interface TimeSignatureControlProps {
  readonly numerator: number;
  readonly denominator: number;
  readonly disabled: boolean;
  readonly onChange: (numerator: number, denominator: number) => void;
}

const NUMERATORS = Array.from({ length: 32 }, (_, index) => index + 1);
const DENOMINATORS = [1, 2, 4, 8, 16, 32];

export function TimeSignatureControl({
  numerator,
  denominator,
  disabled,
  onChange,
}: TimeSignatureControlProps): ReactElement {
  return (
    <div
      className="arrangement-timesig"
      role="group"
      aria-label="Time signature"
      title="Time signature"
    >
      <select
        className="arrangement-select"
        data-testid="arrangement-timesig-num"
        aria-label="Time signature numerator"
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
      <span className="arrangement-timesig__slash" aria-hidden="true">
        /
      </span>
      <select
        className="arrangement-select"
        data-testid="arrangement-timesig-den"
        aria-label="Time signature denominator"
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
