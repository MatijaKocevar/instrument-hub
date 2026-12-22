import type { ChangeEvent, ReactElement } from "react";

import type { ControlAudioPatch, ControlAudioState } from "../../../api/client";
import { formatSampleRate } from "../utils/model";

function uniqueSorted(values: number[], current: number): number[] {
  const numbers = values.filter((value) => Number.isFinite(value));

  if (!numbers.includes(current)) numbers.push(current);

  return [...new Set(numbers)].sort((a, b) => a - b);
}

interface DeviceControlsProps {
  readonly audio: ControlAudioState;
  readonly busy: boolean;
  readonly onChange?: ((patch: ControlAudioPatch) => void) | undefined;
}

export function DeviceControls({
  audio,
  busy,
  onChange,
}: DeviceControlsProps): ReactElement {
  const sampleRates = uniqueSorted(audio.sampleRates, audio.sampleRate);
  const bufferSizes = uniqueSorted(audio.bufferSizes, audio.bufferSize);
  const disabled = busy || onChange === undefined;

  return (
    <div className="grid grid-cols-[repeat(auto-fit,_minmax(10.5rem,_1fr))] gap-[var(--ih-space-2)] [.audio-settings\_\_panel_&]:grid-cols-[repeat(auto-fit,_minmax(9rem,_1fr))] audio-settings__controls">
      <label className="flex flex-col gap-[var(--ih-space-1)] text-[var(--ih-muted)] text-[12px] [&_select]:w-[100%] [&_select]:min-h-[44px] [&_select]:[border:1px_solid_var(--ih-border)] [&_select]:rounded-[var(--ih-radius)] [&_select]:p-[0_8px] [&_select]:[background:var(--ih-inset)] [&_select]:text-[var(--ih-text-bright)] [&_select]:[font:inherit] [&_select]:text-[13px] [&_select]:[touch-action:manipulation] [&_select:focus-visible]:[border-color:var(--ih-accent)] [.audio-settings\_\_panel_&]:min-w-[0] audio-settings__control">
        <span>Device type</span>
        <select
          data-testid="device-type-select"
          value={audio.deviceType}
          disabled={disabled}
          onChange={(event: ChangeEvent<HTMLSelectElement>) => {
            onChange?.({ deviceType: event.target.value });
          }}
        >
          {audio.deviceTypes.map((type) => (
            <option value={type} key={type}>
              {type}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-[var(--ih-space-1)] text-[var(--ih-muted)] text-[12px] [&_select]:w-[100%] [&_select]:min-h-[44px] [&_select]:[border:1px_solid_var(--ih-border)] [&_select]:rounded-[var(--ih-radius)] [&_select]:p-[0_8px] [&_select]:[background:var(--ih-inset)] [&_select]:text-[var(--ih-text-bright)] [&_select]:[font:inherit] [&_select]:text-[13px] [&_select]:[touch-action:manipulation] [&_select:focus-visible]:[border-color:var(--ih-accent)] [.audio-settings\_\_panel_&]:min-w-[0] audio-settings__control">
        <span>Sample rate</span>
        <select
          data-testid="sample-rate-select"
          value={audio.sampleRate}
          disabled={disabled}
          onChange={(event: ChangeEvent<HTMLSelectElement>) => {
            onChange?.({ sampleRate: Number(event.target.value) });
          }}
        >
          {sampleRates.map((rate) => (
            <option value={rate} key={rate}>
              {formatSampleRate(rate)}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-[var(--ih-space-1)] text-[var(--ih-muted)] text-[12px] [&_select]:w-[100%] [&_select]:min-h-[44px] [&_select]:[border:1px_solid_var(--ih-border)] [&_select]:rounded-[var(--ih-radius)] [&_select]:p-[0_8px] [&_select]:[background:var(--ih-inset)] [&_select]:text-[var(--ih-text-bright)] [&_select]:[font:inherit] [&_select]:text-[13px] [&_select]:[touch-action:manipulation] [&_select:focus-visible]:[border-color:var(--ih-accent)] [.audio-settings\_\_panel_&]:min-w-[0] audio-settings__control">
        <span>Buffer size</span>
        <select
          data-testid="buffer-size-select"
          value={audio.bufferSize}
          disabled={disabled}
          onChange={(event: ChangeEvent<HTMLSelectElement>) => {
            onChange?.({ bufferSize: Number(event.target.value) });
          }}
        >
          {bufferSizes.map((size) => (
            <option value={size} key={size}>
              {size} frames
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
