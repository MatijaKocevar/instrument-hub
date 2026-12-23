import { useState } from "react";
import type { ReactElement } from "react";

import type { ControlAudioMeasurement } from "../../../api/client";
import type { MeasurementSource } from "../../../api/audio";
import { Spinner } from "../../loading";
import { AbButton, AbSelect } from "../../../ui";
import { formatMs } from "../utils/model";

function Measurement({
  measurement,
}: {
  measurement: ControlAudioMeasurement | null | undefined;
}): ReactElement {
  if (measurement === null || measurement === undefined) {
    return (
      <span
        className="text-[10px] text-[var(--ab-muted)] audio-settings__muted"
        data-testid="measure-result"
        data-valid="none"
      >
        Not measured yet
      </span>
    );
  }

  if (!measurement.valid) {
    return (
      <span
        className="m-0 text-[10px] text-[var(--ab-red)] audio-settings__measure-error"
        data-testid="measure-result"
        data-valid="false"
      >
        Measurement failed
      </span>
    );
  }

  return (
    <span
      className="flex flex-col gap-[1px] text-[9px] text-[var(--ab-muted)] [&_strong]:text-[12px] [&_strong]:font-medium [&_strong]:text-[var(--ab-orange-bright)] [&_strong]:[font-family:var(--ih-mono)] [&_strong]:[font-variant-numeric:tabular-nums] audio-settings__measure-result"
      data-testid="measure-result"
      data-valid="true"
    >
      <strong>{formatMs(measurement.roundTripMs)} ms</strong>
      <span>
        {measurement.roundTripSamples} samples · expected{" "}
        {formatMs(measurement.expectedMs)} ms · confidence{" "}
        {Math.round(measurement.confidence * 100)}%
      </span>
    </span>
  );
}

interface MeasureControlProps {
  readonly measurement: ControlAudioMeasurement | null | undefined;
  readonly busy: boolean;
  readonly onMeasure?: ((source: MeasurementSource) => void) | undefined;
}

export function MeasureControl({
  measurement,
  busy,
  onMeasure,
}: MeasureControlProps): ReactElement {
  const [source, setSource] = useState<MeasurementSource>("device");

  return (
    <div className="flex flex-wrap items-center gap-[4px_6px] audio-settings__measure">
      <AbSelect
        className="max-[900px]:max-w-full max-[900px]:flex-[1_1_9rem]"
        data-testid="measure-source"
        data-help="Choose the loopback path used to measure latency."
        aria-label="Latency measurement loopback"
        value={source}
        disabled={busy}
        onChange={(event) => {
          setSource(event.target.value as MeasurementSource);
        }}
      >
        <option value="device">Selected device (cable)</option>
        <option value="loopback">ALSA loopback (internal)</option>
      </AbSelect>
      <AbButton
        variant="active"
        className="min-w-[5rem] font-bold disabled:cursor-progress audio-settings__measure-button"
        help="Play a loopback test signal and measure the round-trip latency."
        data-testid="measure-button"
        disabled={busy || onMeasure === undefined}
        onClick={() => {
          onMeasure?.(source);
        }}
      >
        {busy ? <Spinner label="Measuring latency" /> : null}
        {busy ? "Working…" : "Measure"}
      </AbButton>
      <Measurement measurement={measurement} />
    </div>
  );
}
