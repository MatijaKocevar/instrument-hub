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
      className={`inline-flex h-[22px] items-center gap-[5px] whitespace-nowrap border border-[var(--ab-line)] bg-[var(--ab-deep)] px-[6px] text-[var(--ab-muted)] [font-family:var(--ih-mono)] text-[10px] [font-variant-numeric:tabular-nums] arrangement-recording-readout ${variantClass("arrangement-recording-readout--", phase)} arrangement-recording-readout--${phase}`}
      data-testid="arrangement-recording-readout"
      data-phase={phase}
      data-length-ticks={lengthTicks}
      data-armed-count={armedCount}
      data-error={error}
      role="status"
      title={title}
    >
      <span
        className="h-[6px] w-[6px] flex-none rounded-[999px] bg-[var(--ab-dim)] [.arrangement-recording-readout--armed_&]:bg-[var(--ab-red)] [.arrangement-recording-readout--recording_&]:bg-[var(--ab-red)] [.arrangement-recording-readout--recording_&]:animate-[transport-record-pulse_1s_ease-in-out_infinite] [.arrangement-recording-readout--count-in_&]:bg-[var(--ab-yellow)] [.arrangement-recording-readout--finalizing_&]:bg-[var(--ab-yellow)] [.arrangement-recording-readout--error_&]:bg-[var(--ab-red)] motion-reduce:[.arrangement-recording-readout--recording_&]:animate-none arrangement-recording-readout__dot"
        aria-hidden="true"
      />
      <span className="font-semibold arrangement-recording-readout__label">
        {label}
      </span>
      {phase === "recording" && recording?.loopEnabled === true ? (
        <span className="border border-[var(--ab-orange)] px-[3px] text-[8px] font-bold tracking-[0.05em] text-[var(--ab-orange)] [font-family:var(--ih-font)] arrangement-recording-readout__tag">
          LOOP
        </span>
      ) : null}
    </div>
  );
}
