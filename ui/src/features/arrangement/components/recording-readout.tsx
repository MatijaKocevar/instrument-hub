import { variantClass } from "../../../class-variants";
import type { ReactElement } from "react";

import type {
  ControlRecordingState,
  ControlTransport,
} from "../../../api/client";
import {
  formatRecordingDuration,
  recordingPhaseOf,
} from "../utils/recording-model";

interface RecordingReadoutProps {
  readonly recording: ControlRecordingState | null;
  readonly transport: ControlTransport | null;
  readonly ppq: number;
  readonly bpm: number;
}

export function RecordingReadout({
  recording,
  transport,
  ppq,
  bpm,
}: RecordingReadoutProps): ReactElement | null {
  const phase = recordingPhaseOf(recording, transport);

  if (phase === "idle") return null;

  const lengthTicks = recording?.lengthTicks ?? 0;
  const armedCount = recording?.armedTrackIds.length ?? 0;
  const error = recording?.error ?? "";
  const beatsRemaining =
    recording?.countInBeatsRemaining ?? transport?.countInBeatsRemaining ?? 0;
  let label = `${String(armedCount)} armed`;

  if (phase === "count-in")
    label = `Count-in · ${String(beatsRemaining)} beat${beatsRemaining === 1 ? "" : "s"}`;
  else if (phase === "recording")
    label = `REC ${formatRecordingDuration(lengthTicks, ppq, bpm)}`;
  else if (phase === "finalizing") label = "Finalizing…";
  else if (phase === "error") label = "Rec error";

  const title =
    phase === "error" && error.length > 0
      ? error
      : phase === "recording"
        ? recording?.loopEnabled === true
          ? "Recording loop take"
          : "Recording live"
        : "Recording status";

  return (
    <div
      className={`inline-flex items-center gap-[5px] min-h-[30px] p-[2px_8px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-inset)] text-[var(--ih-muted)] [font-family:var(--ih-mono)] text-[11px] [font-variant-numeric:tabular-nums] whitespace-nowrap arrangement-recording-readout ${variantClass("arrangement-recording-readout--", phase)} arrangement-recording-readout--${phase}`}
      data-testid="arrangement-recording-readout"
      data-phase={phase}
      data-length-ticks={lengthTicks}
      data-armed-count={armedCount}
      data-error={error}
      role="status"
      title={title}
    >
      <span
        className="w-[7px] h-[7px] flex-none rounded-[999px] [background:var(--ih-dim)] [.arrangement-recording-readout--armed_&]:[background:#e05d5d] [.arrangement-recording-readout--armed_&]:shadow-[0_0_6px_rgb(224_93_93_/_75%)] [.arrangement-recording-readout--recording_&]:[background:#e05d5d] [.arrangement-recording-readout--recording_&]:shadow-[0_0_6px_rgb(224_93_93_/_75%)] [.arrangement-recording-readout--recording_&]:animate-[transport-record-pulse_1s_ease-in-out_infinite] [.arrangement-recording-readout--count-in_&]:[background:var(--ih-warning)] [.arrangement-recording-readout--finalizing_&]:[background:var(--ih-warning)] [.arrangement-recording-readout--error_&]:[background:var(--ih-danger)] motion-reduce:[.arrangement-recording-readout--recording_&]:animate-none arrangement-recording-readout__dot"
        aria-hidden="true"
      />
      <span className="font-semibold arrangement-recording-readout__label">
        {label}
      </span>
      {phase === "recording" && recording?.loopEnabled === true ? (
        <span className="p-[0_4px] [border:1px_solid_rgb(240_205_142_/_45%)] rounded-[3px] text-[#f0cd8e] [font-family:var(--ih-font)] text-[8px] font-bold tracking-[0.05em] arrangement-recording-readout__tag">
          LOOP
        </span>
      ) : null}
    </div>
  );
}
