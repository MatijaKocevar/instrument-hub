import { useState, type ReactElement } from "react";

import type { ControlAudioPatch, ControlAudioState } from "../../../api/client";
import { AbButton, AbSelect } from "../../../ui";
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
      className="flex min-w-0 flex-col gap-[6px] audio-settings__picker"
      aria-label="Output device"
      data-testid="device-picker"
    >
      <div
        className="flex max-h-[min(52vh,_22rem)] flex-col gap-[2px] overflow-y-auto pr-[2px] audio-settings__device-grid"
        role="radiogroup"
        aria-label="Audio devices"
        data-testid="device-list"
      >
        {devices.length === 0 ? (
          <span className="text-[10px] text-[var(--ab-muted)] audio-settings__muted">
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

      <header className="flex flex-wrap items-center justify-end gap-[6px] audio-settings__picker-head">
        <AbButton
          variant={advanced ? "active" : "default"}
          className="font-bold"
          help="Show or hide raw ALSA PCM device names for troubleshooting."
          data-testid="device-advanced-toggle"
          aria-expanded={advanced}
          aria-controls="device-advanced-list"
          onClick={() => {
            setAdvanced((open) => !open);
          }}
        >
          Advanced
        </AbButton>
      </header>

      <div
        id="device-advanced-list"
        className="flex flex-col gap-[5px] border border-[var(--ab-line)] bg-[var(--ab-deep)] p-[8px] [&[hidden]]:hidden audio-settings__advanced"
        data-testid="device-advanced"
        data-open={String(advanced)}
        hidden={!advanced}
      >
        <label className="flex min-w-0 flex-col gap-[2px] text-[9px] font-bold uppercase tracking-[0.06em] text-[var(--ab-muted)] audio-settings__control">
          <span>Raw ALSA PCM</span>
          <AbSelect
            className="w-full"
            data-testid="device-select"
            data-help="Select a raw ALSA PCM device directly, bypassing the card picker."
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
          </AbSelect>
        </label>
        <p className="m-0 text-[9px] leading-[1.35] text-[var(--ab-muted)] audio-settings__advanced-note">
          Raw ALSA PCM names bypass the card picker. Use them only when the
          device you need is not listed above.
        </p>
      </div>
    </section>
  );
}
