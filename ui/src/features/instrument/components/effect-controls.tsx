import type { ReactElement } from "react";

import { AbKnob } from "../../../ui";

export interface EffectKnobProps {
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
  readonly disabled?: boolean;
  readonly size?: "sm" | "md";
  readonly scale?: "linear" | "log";
}

export function EffectKnob({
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
  disabled = false,
  size = "md",
  scale = "linear",
}: EffectKnobProps): ReactElement {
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
      disabled={disabled}
      size={size}
      scale={scale}
      className="instrument__effect-knob"
    />
  );
}

export function effectToggleClassName(active: boolean): string {
  return `h-[20px] [border:1px_solid_var(--ab-line)] [background:var(--ab-stage)] text-[var(--ab-muted)] [font:inherit] text-[9px] font-semibold uppercase leading-none cursor-pointer [touch-action:manipulation] [&:hover:not(:disabled)]:[border-color:var(--ab-line-soft)] [&:hover:not(:disabled)]:text-[var(--ab-text-bright)] [&:disabled]:opacity-[0.45] [&:disabled]:cursor-not-allowed instrument__toggle instrument__toggle--small${active ? " [border-color:var(--ab-orange)] [background:var(--ab-orange)] text-[var(--ab-on-accent)] [&:hover:not(:disabled)]:[border-color:var(--ab-orange-bright)] [&:hover:not(:disabled)]:[background:var(--ab-orange-bright)] [&:hover:not(:disabled)]:text-[var(--ab-on-accent)] instrument__toggle--on" : ""}`;
}

export function clampParameter(
  value: number | undefined,
  min: number,
  max: number,
  fallback: number,
): number {
  if (value === undefined || !Number.isFinite(value)) return fallback;

  return Math.min(max, Math.max(min, value));
}

export function formatFrequencyHz(value: number): string {
  if (value >= 1000) return `${(value / 1000).toFixed(1)} kHz`;

  return `${String(Math.round(value))} Hz`;
}

export function formatMilliseconds(value: number): string {
  if (value >= 1000) return `${(value / 1000).toFixed(2)} s`;

  return `${value < 10 ? value.toFixed(1) : String(Math.round(value))} ms`;
}
