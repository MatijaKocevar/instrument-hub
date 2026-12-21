import type { ReactElement } from "react";

import type { ControlRecordingState, ControlTransport } from "../../api/client";
import { formatRecordingDuration, recordingPhaseOf } from "./recordingModel";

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
      className={`arrangement-recording-readout arrangement-recording-readout--${phase}`}
      data-testid="arrangement-recording-readout"
      data-phase={phase}
      data-length-ticks={lengthTicks}
      data-armed-count={armedCount}
      data-error={error}
      role="status"
      title={title}
    >
      <span className="arrangement-recording-readout__dot" aria-hidden="true" />
      <span className="arrangement-recording-readout__label">{label}</span>
      {phase === "recording" && recording?.loopEnabled === true ? (
        <span className="arrangement-recording-readout__tag">LOOP</span>
      ) : null}
    </div>
  );
}
