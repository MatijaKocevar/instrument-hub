import { useState } from "react";
import type { ReactElement } from "react";

import type { ControlAudioMeasurement } from "../../../api/client";
import type { MeasurementSource } from "../../../api/audio";
import { Spinner } from "../../loading";
import { formatMs } from "../utils/model";

function Measurement({
  measurement,
}: {
  measurement: ControlAudioMeasurement | null | undefined;
}): ReactElement {
  if (measurement === null || measurement === undefined) {
    return (
      <span
        className="text-[var(--ih-muted)] text-[11px] audio-settings__muted"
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
        className="m-[0] text-[var(--ih-danger)] text-[12px] audio-settings__measure-error"
        data-testid="measure-result"
        data-valid="false"
      >
        Measurement failed
      </span>
    );
  }

  return (
    <span
      className="flex flex-col gap-[1px] text-[11px] text-[var(--ih-muted)] [&_strong]:text-[var(--ih-accent-bright)] [&_strong]:[font-family:var(--ih-mono)] [&_strong]:text-[14px] [&_strong]:font-medium [&_strong]:[font-variant-numeric:tabular-nums] audio-settings__measure-result"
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
    <div className="flex flex-wrap items-center gap-[var(--ih-space-1)_var(--ih-space-2)] p-[var(--ih-space-2)] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-panel)] [&_button]:inline-flex [&_button]:min-h-[44px] [&_button]:min-w-[6.5rem] [&_button]:items-center [&_button]:justify-center [&_button]:gap-[var(--ih-space-1)] [&_button]:[border:1px_solid_var(--ih-accent)] [&_button]:rounded-[var(--ih-radius)] [&_button]:p-[0_10px] [&_button]:[background:var(--ih-accent-soft)] [&_button]:text-[var(--ih-accent-bright)] [&_button]:[font:inherit] [&_button]:text-[12px] [&_button]:font-semibold [&_button]:cursor-pointer [&_button]:[touch-action:manipulation] [&_button:disabled]:[cursor:progress] [&_button:disabled]:opacity-[0.55] audio-settings__measure">
      <select
        className="min-h-[44px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] p-[0_8px] [background:var(--ih-inset)] text-[var(--ih-text)] [font:inherit] text-[12px] max-[900px]:flex-[1_1_9rem] max-[900px]:min-w-[0] max-[900px]:max-w-[100%] audio-settings__measure-source"
        data-testid="measure-source"
        aria-label="Latency measurement loopback"
        value={source}
        disabled={busy}
        onChange={(event) => {
          setSource(event.target.value as MeasurementSource);
        }}
      >
        <option value="device">Selected device (cable)</option>
        <option value="loopback">ALSA loopback (internal)</option>
      </select>
      <button
        type="button"
        data-testid="measure-button"
        disabled={busy || onMeasure === undefined}
        onClick={() => {
          onMeasure?.(source);
        }}
      >
        {busy ? <Spinner label="Measuring latency" /> : null}
        {busy ? "Working…" : "Measure"}
      </button>
      <Measurement measurement={measurement} />
    </div>
  );
}
