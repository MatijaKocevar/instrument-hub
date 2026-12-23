import type { ReactElement, ReactNode } from "react";

import {
  TRACK_DEFAULT_GAIN,
  TRACK_MAX_DB,
  TRACK_MIN_DB,
  TRACK_VOLUME_TICKS,
  clampTrackVolumeGain,
  trackDbForGain,
  trackVolumePercentForPosition,
  trackVolumePositionForGain,
  trackVolumeStepForGain,
} from "../utils/track-volume";
import { useTrackVolumeInput } from "../hooks/use-track-volume-input";

export interface VolumeFaderProps {
  readonly gain: number;
  readonly inactive: boolean;
  readonly label: string;
  readonly testIdPrefix: string;
  readonly index?: number;
  readonly onChange: ((gain: number) => void) | undefined;
  readonly meter: ReactNode;
}

export function VolumeFader({
  gain: rawGain,
  inactive,
  label,
  testIdPrefix,
  index,
  onChange,
  meter,
}: VolumeFaderProps): ReactElement {
  const gain = clampTrackVolumeGain(rawGain);
  const volumeDb = trackDbForGain(gain);
  const position = trackVolumePositionForGain(gain);
  const step = trackVolumeStepForGain(gain);
  const over = gain > 1 + 1e-6;
  const disabled = inactive || onChange === undefined;
  const dbValue = volumeDb.toFixed(1);
  const readoutDb = `${dbValue} dB`;
  const input = useTrackVolumeInput({
    gain,
    disabled,
    onChange,
  });

  return (
    <div
      className={`relative w-full min-w-0 flex-1 min-h-[10rem] [background:var(--ab-row)] select-none pointer-coarse:min-h-[17rem] [.stage\\_\\_mixer_&]:min-h-[0] [.stage\\_\\_mixer_&]:h-full track-grid__volume${inactive ? " track-grid__volume--inactive" : ""}${over ? " track-grid__volume--over" : ""}`}
      data-testid={`${testIdPrefix}-fader`}
      data-track-index={index}
      data-volume-step={step}
      data-gain={gain.toFixed(6)}
      data-db={dbValue}
      data-dragging={input.dragging ? "true" : "false"}
      data-inactive={inactive ? "true" : "false"}
    >
      <span
        className="absolute top-[5px] right-[5px] z-[5] flex justify-end pointer-events-none track-grid__fader-readout"
        data-testid={`${testIdPrefix}-fader-readout`}
        data-track-index={index}
        data-volume-step={step}
        data-db={dbValue}
      >
        <span className="[font-family:var(--ih-mono)] text-[9px] leading-none text-[var(--ab-text-bright)] [.track-grid__volume--over_&]:text-[var(--ab-yellow)] [.track-grid__volume--inactive_&]:text-[var(--ab-dim)] track-grid__fader-db">
          {readoutDb}
        </span>
      </span>

      <div
        className="absolute inset-[0] z-[4] pointer-events-none track-grid__fader-visual"
        aria-hidden="true"
      >
        <div className="absolute inset-[42px_0_18px] [.stage\_\_mixer_&]:inset-[30px_0_14px] track-grid__fader-track">
          <span
            className={`[.track-grid\\_\\_volume[data-dragging=true]_&]:[transition:none] absolute bottom-[0] left-[38%] z-[3] w-[18px] h-[7px] [border:1px_solid_var(--ab-line)] rounded-[0] [background:var(--ih-fader-handle)] [transform:translate(-50%,_50%)] [transition:bottom_120ms_linear] [.track-grid\\_\\_volume--inactive_&]:[border-color:var(--ab-line)] [.track-grid\\_\\_volume--inactive_&]:[background:var(--ab-line-soft)] [.track-grid\\_\\_volume--inactive_&]:opacity-[0.45] [.track-grid\\_\\_volume--inactive_&]:[transform:translate(-50%,_-50%)] motion-reduce:[transition:none] motion-reduce:animate-none track-grid__fader-cap${over ? " [background:var(--ab-yellow)] track-grid__fader-cap--over" : ""}${gain <= 0 ? " track-grid__fader-cap--bottom" : ""}`}
            data-testid={`${testIdPrefix}-fader-cap`}
            data-step={step}
            style={{
              bottom: `${String(trackVolumePercentForPosition(position))}%`,
            }}
          />

          <div className="absolute inset-[0] z-[2] track-grid__fader-scale">
            {TRACK_VOLUME_TICKS.map((tick) => {
              const reached = !inactive && position + 1e-6 >= tick.position;
              const active = !inactive && Math.abs(volumeDb - tick.db) < 0.05;
              const tickOver = tick.db > 0;

              return (
                <span
                  key={tick.db}
                  className={`absolute right-[3px] left-[calc(38%_+_10px)] flex items-center gap-[3px] h-[1px] [transform:translateY(50%)] [.stage\\_\\_mixer_&:nth-child(1)]:hidden [.stage\\_\\_mixer_&:nth-child(6)]:hidden track-grid__fader-tick${reached ? " track-grid__fader-tick--reached" : ""}${active ? " track-grid__fader-tick--active" : ""}${tickOver ? " track-grid__fader-tick--over" : ""}`}
                  data-testid={`${testIdPrefix}-fader-tick`}
                  data-db={tick.db}
                  data-position={tick.position * 100}
                  data-label={tick.label}
                  data-active={active ? "true" : "false"}
                  data-reached={reached ? "true" : "false"}
                  data-over={tickOver ? "true" : "false"}
                  style={{
                    bottom: `${String(trackVolumePercentForPosition(tick.position))}%`,
                  }}
                >
                  <span className="w-[4px] h-[1px] flex-none [background:var(--ab-line-soft)] [.track-grid\_\_fader-tick--reached_&]:[background:var(--ab-text)] [.track-grid\_\_fader-tick--over_&]:[background:var(--ab-yellow)] [.track-grid\_\_volume--inactive_&]:[background:var(--ab-line-soft)] track-grid__fader-tick-line" />
                  <span className="overflow-hidden text-[var(--ab-muted)] [font-family:var(--ih-mono)] text-[9px] font-medium [font-variant-numeric:tabular-nums] leading-[1] text-ellipsis whitespace-nowrap [.track-grid\_\_fader-tick--reached_&]:text-[var(--ab-muted)] [.track-grid\_\_fader-tick--active_&]:text-[var(--ab-text-bright)] [.track-grid\_\_fader-tick--over_&]:text-[var(--ab-yellow)] [.track-grid\_\_fader-tick--over.track-grid\_\_fader-tick--active_&]:text-[var(--ab-orange-bright)] [.track-grid\_\_volume--inactive_&]:text-[var(--ab-dim)] track-grid__fader-label">
                    {tick.label}
                  </span>
                </span>
              );
            })}
          </div>
        </div>
      </div>

      <div
        className="absolute inset-[42px_0_18px] z-[2] cursor-ns-resize [touch-action:pan-x] [&:focus-visible]:[outline:1px_solid_var(--ab-orange)] [&:focus-visible]:-outline-offset-[1px] [.track-grid\_\_volume[data-dragging=true]_&]:cursor-grabbing [.track-grid\_\_volume--inactive_&]:cursor-default [.stage\_\_mixer_&]:inset-[30px_0_14px] track-grid__fader-input"
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label={label}
        aria-orientation="vertical"
        aria-valuemin={TRACK_MIN_DB}
        aria-valuemax={TRACK_MAX_DB}
        aria-valuenow={Number(volumeDb.toFixed(1))}
        aria-valuetext={inactive ? "unavailable" : readoutDb}
        aria-disabled={disabled}
        data-testid={`${testIdPrefix}-volume`}
        data-track-index={index}
        data-step={step}
        data-volume-step={step}
        data-gain={gain.toFixed(6)}
        data-db={dbValue}
        data-dragging={input.dragging ? "true" : "false"}
        data-help={`Drag vertically to set ${label}. Double-click resets to 0 dB.`}
        onPointerDown={input.onPointerDown}
        onPointerMove={input.onPointerMove}
        onPointerUp={input.onPointerUp}
        onPointerCancel={input.onPointerCancel}
        onLostPointerCapture={input.onLostPointerCapture}
        onDoubleClick={() => {
          if (!disabled) onChange?.(TRACK_DEFAULT_GAIN);
        }}
        onKeyDown={input.onKeyDown}
      />

      {meter}
    </div>
  );
}
