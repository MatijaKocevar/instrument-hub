import {
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactElement,
} from "react";

import { cx } from "./styles";

interface Point {
  readonly x: number;
  readonly y: number;
}

function polar(radius: number, degrees: number): Point {
  const radians = ((degrees - 90) * Math.PI) / 180;

  return {
    x: 16 + radius * Math.cos(radians),
    y: 16 + radius * Math.sin(radians),
  };
}

function arcPath(
  radius: number,
  fromDegrees: number,
  toDegrees: number,
): string {
  const start = polar(radius, fromDegrees);
  const end = polar(radius, toDegrees);
  const large = Math.abs(toDegrees - fromDegrees) > 180 ? 1 : 0;
  const sweep = toDegrees >= fromDegrees ? 1 : 0;

  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${radius} ${radius} 0 ${large} ${sweep} ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function snap(value: number, min: number, step: number): number {
  const stepped = Math.round((value - min) / step) * step + min;

  return Number(stepped.toFixed(6));
}

interface DragState {
  readonly startX: number;
  readonly startY: number;
  readonly startValue: number;
}

export interface AbKnobProps {
  readonly label: string;
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly display: string;
  readonly onChange: (value: number) => void;
  readonly onReset?: (() => void) | undefined;
  readonly disabled?: boolean;
  readonly testId?: string;
  readonly help?: string;
  readonly size?: "sm" | "md";
  readonly layout?: "stack" | "inline";
  readonly className?: string | undefined;
  readonly id?: string | undefined;
  readonly valueTestId?: string | undefined;
  readonly scale?: "linear" | "log";
}

export function AbKnob({
  label,
  value,
  min,
  max,
  step,
  display,
  onChange,
  onReset,
  disabled = false,
  testId,
  help,
  size = "md",
  layout = "stack",
  className,
  id,
  valueTestId,
  scale = "linear",
}: AbKnobProps): ReactElement {
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef<DragState | null>(null);
  const range = Math.max(1e-9, max - min);
  const logarithmic = scale === "log" && min > 0 && max > min;
  const toNormalised = (input: number): number =>
    logarithmic
      ? Math.log(clamp(input, min, max) / min) / Math.log(max / min)
      : (input - min) / range;
  const fromNormalised = (input: number): number =>
    logarithmic
      ? min * (max / min) ** clamp(input, 0, 1)
      : min + clamp(input, 0, 1) * range;
  const normalised = clamp(toNormalised(value), 0, 1);
  const angle = -135 + normalised * 270;
  const visual = size === "sm" ? 22 : 30;
  const hit = size === "sm" ? 22 : 34;
  const radius = size === "sm" ? 8.5 : 11;
  const stroke = size === "sm" ? 2.5 : 3;
  const start = -135;
  const end = 135;

  const commit = (next: number): void => {
    const clamped = clamp(snap(next, min, step), min, max);

    if (Math.abs(clamped - value) > 1e-9) onChange(clamped);
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>): void => {
    if (disabled || event.button !== 0) return;

    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.focus();
    dragRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      startValue: value,
    };
    setDragging(true);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>): void => {
    const drag = dragRef.current;

    if (drag === null) return;

    const dx = event.clientX - drag.startX;
    const dy = drag.startY - event.clientY;
    const deltaPixels = Math.abs(dx) >= Math.abs(dy) ? dx : dy;
    const pixelsPerRange = event.shiftKey ? 420 : 130;
    const delta = deltaPixels / pixelsPerRange;

    commit(fromNormalised(toNormalised(drag.startValue) + delta));
  };

  const finishDrag = (event: PointerEvent<HTMLDivElement>): void => {
    if (dragRef.current === null) return;

    dragRef.current = null;
    setDragging(false);

    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (disabled) return;

    const coarse = Math.max(step, range / 10);
    let next: number | null = null;

    if (logarithmic) {
      const stepNormalised = event.shiftKey ? 0.1 : 0.01;

      if (event.key === "ArrowUp" || event.key === "ArrowRight")
        next = fromNormalised(normalised + stepNormalised);
      else if (event.key === "ArrowDown" || event.key === "ArrowLeft")
        next = fromNormalised(normalised - stepNormalised);
      else if (event.key === "PageUp") next = fromNormalised(normalised + 0.05);
      else if (event.key === "PageDown")
        next = fromNormalised(normalised - 0.05);
      else if (event.key === "Home") next = min;
      else if (event.key === "End") next = max;
    } else if (event.key === "ArrowUp" || event.key === "ArrowRight")
      next = value + (event.shiftKey ? coarse : step);
    else if (event.key === "ArrowDown" || event.key === "ArrowLeft")
      next = value - (event.shiftKey ? coarse : step);
    else if (event.key === "PageUp") next = value + coarse;
    else if (event.key === "PageDown") next = value - coarse;
    else if (event.key === "Home") next = min;
    else if (event.key === "End") next = max;

    if (next === null) return;

    event.preventDefault();
    commit(next);
  };

  const indicator = polar(radius * 0.72, angle);
  const current = polar(radius, angle);

  return (
    <div
      id={id}
      className={cx(
        "relative flex select-none touch-none outline-none [&:focus-visible]:[outline:1px_solid_var(--ab-orange)] [&:focus-visible]:outline-offset-[1px]",
        layout === "inline"
          ? "min-h-[20px] min-w-0 items-center gap-[4px] rounded-[1px] px-[2px] hover:bg-[var(--ab-hover)]"
          : "w-[52px] flex-none flex-col items-center gap-[0px] text-center",
        disabled
          ? "cursor-default opacity-45"
          : dragging
            ? "cursor-grabbing bg-[rgb(255_165_41_/_8%)]"
            : "cursor-ew-resize",
        className,
      )}
      data-testid={testId}
      data-value={value.toFixed(3)}
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-label={label}
      aria-orientation="vertical"
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={Number(value.toFixed(3))}
      aria-valuetext={display}
      aria-disabled={disabled}
      title={help ?? `${label}: ${display}`}
      data-help-title={label}
      data-help-body={
        help ??
        `Drag or use the arrow keys to change ${label.toLowerCase()}. Current value: ${display}.`
      }
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      onLostPointerCapture={() => {
        dragRef.current = null;
        setDragging(false);
      }}
      onDoubleClick={() => {
        if (!disabled) onReset?.();
      }}
      onKeyDown={onKeyDown}
    >
      {layout === "stack" ? (
        <span className="max-w-full truncate text-[9px] leading-[11px] text-[var(--ab-muted)]">
          {label}
        </span>
      ) : null}
      <span
        className="pointer-events-none flex flex-none items-center justify-center"
        style={{ width: hit, height: hit }}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 32 32"
          width={visual}
          height={visual}
          className="block overflow-visible"
        >
          <circle
            cx="16"
            cy="16"
            r="13"
            fill="#1f1f1f"
            stroke="#141414"
            strokeWidth="1"
          />
          <path
            d={arcPath(radius, start, end)}
            fill="none"
            stroke="#151515"
            strokeWidth={stroke}
          />
          {normalised > 0.001 ? (
            <path
              d={arcPath(radius, start, angle)}
              fill="none"
              stroke="#ffa529"
              strokeWidth={stroke}
            />
          ) : null}
          <circle
            cx="16"
            cy="16"
            r={radius * 0.68}
            fill="#3d3d3d"
            stroke="#151515"
            strokeWidth="1"
          />
          <line
            x1="16"
            y1="16"
            x2={indicator.x}
            y2={indicator.y}
            stroke="#f3f3f3"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <circle cx={current.x} cy={current.y} r="1.2" fill="#ffa529" />
        </svg>
      </span>
      {layout === "stack" ? (
        <output
          className="max-w-full truncate [font-family:var(--ih-mono)] text-[9px] leading-[11px] text-[var(--ab-text-bright)] [font-variant-numeric:tabular-nums]"
          {...(valueTestId !== undefined ? { "data-testid": valueTestId } : {})}
        >
          {display}
        </output>
      ) : (
        <span className="min-w-0 flex-auto truncate whitespace-nowrap text-[9px] leading-[12px] text-[var(--ab-muted)]">
          {label}
          <span
            className="ml-[3px] [font-family:var(--ih-mono)] text-[var(--ab-text-bright)]"
            {...(valueTestId !== undefined
              ? { "data-testid": valueTestId }
              : {})}
          >
            {display}
          </span>
        </span>
      )}
    </div>
  );
}

export interface AbKnobFieldProps {
  readonly label: string;
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly display: string;
  readonly valueTestId?: string | undefined;
  readonly onChange: (value: number) => void;
  readonly disabled?: boolean;
  readonly testId?: string;
  readonly help?: string;
  readonly id?: string;
}

export function AbKnobField(props: AbKnobFieldProps): ReactElement {
  return <AbKnob {...props} />;
}
