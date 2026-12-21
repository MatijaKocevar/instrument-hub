import type { ReactElement } from "react";

import type { ControlRecordingState, ControlTransport } from "../../api/client";
import { formatRecordingDuration, type RecordingPhase } from "./recordingModel";

interface RecordingOverlayProps {
  readonly phase: RecordingPhase;
  readonly recording: ControlRecordingState | null;
  readonly transport: ControlTransport | null;
  readonly ppq: number;
  readonly bpm: number;
}

export function RecordingOverlay({
  phase,
  recording,
  transport,
  ppq,
  bpm,
}: RecordingOverlayProps): ReactElement | null {
  if (phase !== "count-in" && phase !== "recording" && phase !== "finalizing")
    return null;

  const lengthTicks = recording?.lengthTicks ?? 0;
  const beatsRemaining =
    recording?.countInBeatsRemaining ?? transport?.countInBeatsRemaining ?? 0;
  const barsRemaining = recording?.countInBarsRemaining ?? 0;
  const timer = formatRecordingDuration(lengthTicks, ppq, bpm);
  const loopEnabled =
    recording?.loopEnabled === true || transport?.loop.enabled === true;

  return (
    <div
      className={`arrangement-recording-overlay arrangement-recording-overlay--${phase}`}
      data-testid="arrangement-recording-overlay"
      data-phase={phase}
      data-count-in-beats={beatsRemaining}
      data-length-ticks={lengthTicks}
      data-timer={timer}
      data-loop={loopEnabled ? "true" : "false"}
      role="status"
      aria-live="polite"
    >
      {phase === "count-in" ? (
        <>
          <span className="arrangement-recording-overlay__label">Count-in</span>
          <span
            className="arrangement-recording-overlay__big"
            data-testid="arrangement-count-in-beats"
          >
            {beatsRemaining > 0
              ? String(beatsRemaining)
              : barsRemaining > 0
                ? String(barsRemaining)
                : "…"}
          </span>
          <span className="arrangement-recording-overlay__sub">
            {barsRemaining > 0
              ? `${String(barsRemaining)} bar${barsRemaining === 1 ? "" : "s"} left`
              : "Get ready…"}
          </span>
        </>
      ) : phase === "recording" ? (
        <>
          <span
            className="arrangement-recording-overlay__dot"
            aria-hidden="true"
          />
          <span className="arrangement-recording-overlay__label">REC</span>
          <span
            className="arrangement-recording-overlay__timer"
            data-testid="arrangement-recording-timer"
          >
            {timer}
          </span>
          {loopEnabled ? (
            <span className="arrangement-recording-overlay__tag">LOOP</span>
          ) : null}
        </>
      ) : (
        <>
          <span
            className="arrangement-recording-overlay__spinner"
            aria-hidden="true"
          />
          <span className="arrangement-recording-overlay__label">
            Finalizing
          </span>
          <span className="arrangement-recording-overlay__sub">
            Writing clips and media…
          </span>
        </>
      )}
    </div>
  );
}
