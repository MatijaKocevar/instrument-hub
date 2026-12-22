import type { ReactElement } from "react";

interface DeEsserSliderProps {
  readonly id: string;
  readonly label: string;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly value: number;
  readonly display: string;
  readonly testId: string;
  readonly onChange: (value: number) => void;
}

export function DeEsserSlider({
  id,
  label,
  min,
  max,
  step,
  value,
  display,
  testId,
  onChange,
}: DeEsserSliderProps): ReactElement {
  return (
    <label
      className="grid grid-cols-[52px_minmax(0,_1fr)_54px] items-center gap-[var(--ih-space-1)] instrument__deesser-row"
      htmlFor={id}
    >
      <span className="text-[var(--ih-muted)] text-[12px] instrument__deesser-label">
        {label}
      </span>
      <input
        id={id}
        className="w-[100%] [accent-color:var(--ih-accent)] [touch-action:manipulation] instrument__deesser-fader"
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        data-testid={testId}
        data-value={value.toFixed(3)}
        onChange={(event) => {
          onChange(Number(event.currentTarget.value));
        }}
      />
      <output className="text-[var(--ih-text-bright)] [font-family:var(--ih-mono)] text-[11px] [font-variant-numeric:tabular-nums] text-right instrument__deesser-value">
        {display}
      </output>
    </label>
  );
}
