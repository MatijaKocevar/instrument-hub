import { useState, type ReactElement } from "react";

import type { ControlAudioPatch, ControlAudioState } from "../../../api/client";
import { DeviceCard } from "./device-card";
import { isCurrentDevice, pickerDevices, rawDevices } from "../utils/model";

export interface DevicePickerProps {
  readonly audio: ControlAudioState;
  readonly busy: boolean;
  readonly onChange?: ((patch: ControlAudioPatch) => void) | undefined;
  readonly initialAdvanced?: boolean;
}

export function DevicePicker({
  audio,
  busy,
  onChange,
  initialAdvanced = false,
}: DevicePickerProps): ReactElement {
  const [advanced, setAdvanced] = useState(initialAdvanced);
  const devices = [...pickerDevices(audio)].sort((a, b) => {
    const selectedA = isCurrentDevice(audio, a) ? 0 : 1;
    const selectedB = isCurrentDevice(audio, b) ? 0 : 1;

    return selectedA - selectedB;
  });
  const raw = rawDevices(audio);
  const disabled = busy || onChange === undefined;
  const rawValue = raw.some(
    (device) =>
      device.type === audio.deviceType && device.name === audio.deviceName,
  )
    ? audio.deviceName
    : "";

  return (
    <section
      className="flex flex-col gap-[var(--ih-space-2)] audio-settings__picker"
      aria-label="Output device"
      data-testid="device-picker"
    >
      <div
        className="grid grid-cols-[repeat(auto-fit,_minmax(12rem,_1fr))] gap-[var(--ih-space-1)] [.audio-settings\_\_panel--devices_&]:flex [.audio-settings\_\_panel--devices_&]:max-h-[min(52vh,_30rem)] [.audio-settings\_\_panel--devices_&]:flex-col [.audio-settings\_\_panel--devices_&]:gap-[var(--ih-space-1)] [.audio-settings\_\_panel--devices_&]:overflow-y-auto [.audio-settings\_\_panel--devices_&]:pr-[2px] audio-settings__device-grid"
        role="radiogroup"
        aria-label="Audio devices"
        data-testid="device-list"
      >
        {devices.length === 0 ? (
          <span className="text-[var(--ih-muted)] text-[11px] audio-settings__muted">
            No audio devices found
          </span>
        ) : (
          devices.map((device) => (
            <DeviceCard
              key={`${device.type}-${device.name}`}
              audio={audio}
              device={device}
              disabled={disabled}
              onChange={onChange}
            />
          ))
        )}
      </div>

      <header className="flex flex-wrap items-center justify-end gap-[var(--ih-space-2)] audio-settings__picker-head">
        <button
          type="button"
          className="min-h-[40px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] p-[0_10px] [background:var(--ih-panel-raised)] text-[var(--ih-text)] [font:inherit] text-[12px] font-medium cursor-pointer [touch-action:manipulation] [&[aria-expanded=true]]:[border-color:var(--ih-accent)] [&[aria-expanded=true]]:[background:var(--ih-accent-soft)] [&[aria-expanded=true]]:text-[var(--ih-accent-bright)] audio-settings__advanced-toggle"
          data-testid="device-advanced-toggle"
          aria-expanded={advanced}
          aria-controls="device-advanced-list"
          onClick={() => {
            setAdvanced((open) => !open);
          }}
        >
          Advanced
        </button>
      </header>

      <div
        id="device-advanced-list"
        className="flex flex-col gap-[var(--ih-space-1)] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] p-[var(--ih-space-2)] [background:var(--ih-inset)] [&[hidden]]:hidden audio-settings__advanced"
        data-testid="device-advanced"
        data-open={String(advanced)}
        hidden={!advanced}
      >
        <label className="flex flex-col gap-[var(--ih-space-1)] text-[var(--ih-muted)] text-[12px] [&_select]:w-[100%] [&_select]:min-h-[44px] [&_select]:[border:1px_solid_var(--ih-border)] [&_select]:rounded-[var(--ih-radius)] [&_select]:p-[0_8px] [&_select]:[background:var(--ih-inset)] [&_select]:text-[var(--ih-text-bright)] [&_select]:[font:inherit] [&_select]:text-[13px] [&_select]:[touch-action:manipulation] [&_select:focus-visible]:[border-color:var(--ih-accent)] [.audio-settings\_\_panel_&]:min-w-[0] audio-settings__control">
          <span>Raw ALSA PCM</span>
          <select
            data-testid="device-select"
            value={rawValue}
            disabled={disabled || raw.length === 0}
            onChange={(event) => {
              const device = raw.find(
                (entry) => entry.name === event.target.value,
              );

              if (device !== undefined)
                onChange?.({
                  deviceType: device.type,
                  deviceName: device.name,
                });
            }}
          >
            <option value="" disabled>
              {raw.length === 0 ? "No raw PCM devices" : "Choose a raw PCM…"}
            </option>
            {raw.map((device) => (
              <option value={device.name} key={`${device.type}-${device.name}`}>
                {device.description === undefined ||
                device.description.length === 0
                  ? device.name
                  : `${device.name} — ${device.description}`}
              </option>
            ))}
          </select>
        </label>
        <p className="m-[0] text-[var(--ih-muted)] text-[12px] audio-settings__advanced-note">
          Raw ALSA PCM names bypass the card picker. Use them only when the
          device you need is not listed above.
        </p>
      </div>
    </section>
  );
}
