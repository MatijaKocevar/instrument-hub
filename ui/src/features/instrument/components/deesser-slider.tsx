import type { ReactElement } from "react";

import { AbKnob } from "../../../ui";

interface DeEsserSliderProps {
  readonly id: string;
  readonly label: string;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly value: number;
  readonly display: string;
  readonly testId: string;
  readonly help: string;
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
  help,
  onChange,
}: DeEsserSliderProps): ReactElement {
  return (
    <AbKnob
      id={id}
      label={label}
      min={min}
      max={max}
      step={step}
      value={value}
      display={display}
      testId={testId}
      help={help}
      onChange={onChange}
      className="instrument__deesser-knob"
    />
  );
}
