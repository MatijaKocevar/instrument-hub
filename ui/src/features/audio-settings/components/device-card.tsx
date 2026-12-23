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

  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      className="grid gap-[1px] min-h-[48px] shrink-0 [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] p-[5px_8px] [background:var(--ih-panel)] text-[var(--ih-text)] [font:inherit] text-left cursor-pointer [touch-action:manipulation] [&:not(:disabled):hover]:[border-color:var(--ih-border-strong)] [&:not(:disabled):hover]:[background:var(--ih-panel-raised)] [&[aria-checked=true]]:[border-color:var(--ih-accent)] [&[aria-checked=true]]:[border-left-width:3px] [&[aria-checked=true]]:[background:var(--ih-accent-soft)] [&:disabled]:cursor-not-allowed [&:disabled]:opacity-[0.7] [.audio-settings\_\_panel--devices_&]:flex [.audio-settings\_\_panel--devices_&]:shrink-0 [.audio-settings\_\_panel--devices_&]:items-center [.audio-settings\_\_panel--devices_&]:justify-between [.audio-settings\_\_panel--devices_&]:gap-[var(--ih-space-2)] [.audio-settings\_\_panel--devices_&]:p-[8px_10px] audio-settings__device-card"
      data-testid="device-card"
      data-device={device.name}
      data-available={String(available)}
      data-selected={String(selected)}
      disabled={disabled || !available}
      onClick={() => {
        onChange?.({ deviceType: device.type, deviceName: device.name });
      }}
    >
      <span className="flex min-w-[0] flex-col gap-[1px] audio-settings__device-text">
        <span
          className="text-[13px] font-semibold [overflow-wrap:anywhere] audio-settings__device-name"
          data-testid="device-name"
        >
          {device.name}
        </span>
        <span
          className="text-[var(--ih-muted)] text-[11px] [overflow-wrap:anywhere] audio-settings__device-description"
          data-testid="device-description"
        >
          {deviceDescription(device)}
        </span>
      </span>
      {available ? (
        selected ? (
          <span className="justify-self-start mt-[2px] [border:1px_solid_var(--ih-accent)] rounded-[var(--ih-radius-sm)] p-[1px_5px] [background:transparent] text-[var(--ih-accent-bright)] text-[10px] font-bold tracking-[0.06em] uppercase flex-none audio-settings__device-badge">
            Selected
          </span>
        ) : null
      ) : (
        <span
          className="mt-[2px] text-[var(--ih-warning)] text-[11px] audio-settings__device-reason"
          data-testid="device-reason"
        >
          {unavailableReason(device)}
        </span>
      )}
    </button>
  );
}
