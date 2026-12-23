import type { ChangeEvent, ReactElement } from "react";

import type { ControlAudioPatch, ControlAudioState } from "../../../api/client";
import { AbSelect } from "../../../ui";
import { formatSampleRate } from "../utils/model";

function uniqueSorted(values: number[], current: number): number[] {
  const numbers = values.filter((value) => Number.isFinite(value));

  if (!numbers.includes(current)) numbers.push(current);

  return [...new Set(numbers)].sort((a, b) => a - b);
}

const CONTROL_FIELD =
  "flex min-w-0 flex-col gap-[2px] text-[9px] font-bold uppercase tracking-[0.06em] text-[var(--ab-muted)] audio-settings__control";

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
    <div className="grid grid-cols-[repeat(auto-fit,_minmax(10.5rem,_1fr))] gap-[8px] [.audio-settings__panel_&]:grid-cols-[repeat(auto-fit,_minmax(9rem,_1fr))] audio-settings__controls">
      <label className={CONTROL_FIELD}>
        <span>Device type</span>
        <AbSelect
          className="w-full"
          data-testid="device-type-select"
          data-help="Choose the audio backend used for output."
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
        </AbSelect>
      </label>

      <label className={CONTROL_FIELD}>
        <span>Sample rate</span>
        <AbSelect
          className="w-full"
          data-testid="sample-rate-select"
          data-help="Choose the engine sample rate. Higher rates lower latency at a higher CPU cost."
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
        </AbSelect>
      </label>

      <label className={CONTROL_FIELD}>
        <span>Buffer size</span>
        <AbSelect
          className="w-full"
          data-testid="buffer-size-select"
          data-help="Choose the audio block size in frames. Smaller buffers reduce latency."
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
        </AbSelect>
      </label>
    </div>
  );
}
