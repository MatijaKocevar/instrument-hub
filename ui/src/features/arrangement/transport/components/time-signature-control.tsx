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
      className="inline-flex items-center gap-[3px] min-w-[0] p-[2px_4px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-inset)] arrangement-timesig"
      role="group"
      aria-label="Time signature"
      title="Time signature"
    >
      <select
        className="min-h-[26px] p-[1px_4px] [border:1px_solid_var(--ih-border)] rounded-[4px] [background:var(--ih-panel)] text-[var(--ih-text)] [font:inherit] text-[11px] cursor-pointer [&:hover:not(:disabled)]:[border-color:var(--ih-border-strong)] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:-outline-offset-[1px] [&:disabled]:opacity-[0.5] [&:disabled]:cursor-default [&_option]:[background:var(--ih-panel)] [&_option]:text-[var(--ih-text)] arrangement-select"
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
      <span
        className="text-[var(--ih-muted)] text-[12px] arrangement-timesig__slash"
        aria-hidden="true"
      >
        /
      </span>
      <select
        className="min-h-[26px] p-[1px_4px] [border:1px_solid_var(--ih-border)] rounded-[4px] [background:var(--ih-panel)] text-[var(--ih-text)] [font:inherit] text-[11px] cursor-pointer [&:hover:not(:disabled)]:[border-color:var(--ih-border-strong)] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:-outline-offset-[1px] [&:disabled]:opacity-[0.5] [&:disabled]:cursor-default [&_option]:[background:var(--ih-panel)] [&_option]:text-[var(--ih-text)] arrangement-select"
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
