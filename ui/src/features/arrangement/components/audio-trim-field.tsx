import type { KeyboardEvent as ReactKeyboardEvent, ReactElement } from "react";

interface AudioTrimFieldProps {
  readonly label: string;
  readonly testId: string;
  readonly value: string;
  readonly hint: string;
  readonly min: number;
  readonly max?: number;
  readonly step: number;
  readonly disabled: boolean;
  readonly onChange: (value: string) => void;
  readonly onCommit: () => void;
  readonly onReset: () => void;
}

export function AudioTrimField({
  label,
  testId,
  value,
  hint,
  min,
  max,
  step,
  disabled,
  onChange,
  onCommit,
  onReset,
}: AudioTrimFieldProps): ReactElement {
  const onKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>): void => {
    if (event.key === "Enter") {
      event.preventDefault();
      event.currentTarget.blur();
    } else if (event.key === "Escape") {
      onReset();
      event.currentTarget.blur();
    }
  };

  return (
    <label className="flex flex-col gap-[2px] min-w-[0] clip-field">
      <span className="text-[var(--ih-muted)] text-[9px] font-bold tracking-[0.05em] uppercase whitespace-nowrap clip-field__label">
        {label}
      </span>
      <input
        className="min-w-[0] h-[25px] p-[2px_6px] [border:1px_solid_var(--ih-border)] rounded-[4px] [background:var(--ih-inset)] text-[var(--ih-text-bright)] [font:inherit] text-[11px] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:-outline-offset-[1px] [&:disabled]:opacity-[0.5] [&:disabled]:cursor-not-allowed clip-field__input"
        data-testid={testId}
        type="number"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(event) => {
          onChange(event.currentTarget.value);
        }}
        onBlur={onCommit}
        onKeyDown={onKeyDown}
      />
      <span className="overflow-hidden text-[var(--ih-dim)] [font-family:var(--ih-mono)] text-[9px] [font-variant-numeric:tabular-nums] text-ellipsis whitespace-nowrap clip-field__hint">
        {hint}
      </span>
    </label>
  );
}
