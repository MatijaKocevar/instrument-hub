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
    <label className="clip-field">
      <span className="clip-field__label">{label}</span>
      <input
        className="clip-field__input"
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
      <span className="clip-field__hint">{hint}</span>
    </label>
  );
}
