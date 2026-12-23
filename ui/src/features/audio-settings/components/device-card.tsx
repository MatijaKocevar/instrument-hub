import type { ReactElement } from "react";

import type {
  ControlAudioDevice,
  ControlAudioPatch,
  ControlAudioState,
} from "../../../api/client";
import {
  deviceDescription,
  isCurrentDevice,
  unavailableReason,
} from "../utils/model";

interface DeviceCardProps {
  readonly audio: ControlAudioState;
  readonly device: ControlAudioDevice;
  readonly disabled: boolean;
  readonly onChange?: ((patch: ControlAudioPatch) => void) | undefined;
}

export function DeviceCard({
  audio,
  device,
  disabled,
  onChange,
}: DeviceCardProps): ReactElement {
  const available = device.available !== false;
  const selected = isCurrentDevice(audio, device);
  const reason = unavailableReason(device);

  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      className="grid min-h-[34px] w-full shrink-0 grid-cols-[minmax(0,_1fr)_auto] items-center gap-[8px] border border-[var(--ab-line)] border-l-[3px] border-l-transparent bg-[var(--ab-deep)] px-[8px] py-[4px] text-left text-[var(--ab-text)] [font:inherit] cursor-pointer [touch-action:manipulation] [&:not(:disabled):not([aria-checked=true]):hover]:bg-[var(--ab-hover)] [&[aria-checked=true]]:border-l-[var(--ab-orange)] [&[aria-checked=true]]:bg-[var(--ab-selected)] [&[aria-checked=true]]:text-[var(--ab-text-bright)] [&:disabled]:cursor-not-allowed [&:disabled]:opacity-[0.6] audio-settings__device-card"
      data-testid="device-card"
      data-device={device.name}
      data-available={String(available)}
      data-selected={String(selected)}
      data-help={
        available
          ? `Use ${device.name} as the audio output device.`
          : `${device.name} is unavailable: ${reason}.`
      }
      disabled={disabled || !available}
      onClick={() => {
        onChange?.({ deviceType: device.type, deviceName: device.name });
      }}
    >
      <span className="flex min-w-0 flex-col gap-[1px] audio-settings__device-text">
        <span
          className="text-[11px] font-bold leading-[1.2] [overflow-wrap:anywhere] audio-settings__device-name"
          data-testid="device-name"
        >
          {device.name}
        </span>
        <span
          className="text-[9px] leading-[1.25] text-[var(--ab-muted)] [overflow-wrap:anywhere] audio-settings__device-description"
          data-testid="device-description"
        >
          {deviceDescription(device)}
        </span>
      </span>
      {available ? (
        selected ? (
          <span className="flex-none justify-self-end text-[9px] font-bold uppercase leading-none tracking-[0.06em] text-[var(--ab-orange-bright)] audio-settings__device-badge">
            Selected
          </span>
        ) : null
      ) : (
        <span
          className="flex-none justify-self-end text-[9px] leading-[1.2] text-[var(--ab-yellow)] audio-settings__device-reason"
          data-testid="device-reason"
        >
          {reason}
        </span>
      )}
    </button>
  );
}
