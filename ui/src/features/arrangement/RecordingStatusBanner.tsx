import type { ReactElement } from "react";

import type { ControlRecordingState } from "../../api/client";
import type { ArrangementLaneTrack } from "./arrangementTypes";
import { isRecordingBusyPhase, type RecordingPhase } from "./recordingModel";

interface RecordingStatusBannerProps {
  readonly recording: ControlRecordingState | null;
  readonly phase: RecordingPhase;
  readonly tracks: readonly ArrangementLaneTrack[];
  readonly loopEnabled: boolean;
}

export function RecordingStatusBanner({
  recording,
  phase,
  tracks,
  loopEnabled,
}: RecordingStatusBannerProps): ReactElement | null {
  const error = recording?.error.trim() ?? "";
  const droppedEvents = (recording?.tracks ?? []).reduce(
    (total, track) => total + track.droppedEvents,
    0,
  );
  const droppedFrames = recording?.droppedAudioFrames ?? 0;
  const showWarning =
    (recording?.glitch === true ||
      recording?.overflow === true ||
      droppedEvents > 0 ||
      droppedFrames > 0) &&
    (isRecordingBusyPhase(phase) || phase === "error");
  const armedTracks = tracks.filter((track) => track.armed);
  const showArmed =
    (phase === "idle" || phase === "armed") && armedTracks.length > 0;
  const hasContent =
    error.length > 0 || phase === "finalizing" || showWarning || showArmed;

  if (!hasContent) return null;

  return (
    <div
      className="arrangement-status"
      data-testid="arrangement-recording-status"
    >
      {error.length > 0 ? (
        <div
          className="arrangement-banner arrangement-banner--error"
          role="alert"
          data-testid="arrangement-recording-error"
        >
          <span>Recording error: {error}</span>
        </div>
      ) : null}

      {phase === "finalizing" ? (
        <div
          className="arrangement-banner arrangement-banner--finalizing"
          role="status"
          data-testid="arrangement-recording-finalizing"
        >
          <span className="arrangement-banner__spinner" aria-hidden="true" />
          <span>Finalizing recording — writing clips and media…</span>
        </div>
      ) : null}

      {showWarning ? (
        <div
          className="arrangement-banner arrangement-banner--warming"
          role="status"
          data-testid="arrangement-recording-warning"
        >
          <span>
            Recording glitch detected — {String(droppedFrames)} audio frames and{" "}
            {String(droppedEvents)} MIDI events dropped.
          </span>
        </div>
      ) : null}

      {showArmed ? (
        <div
          className="arrangement-banner arrangement-banner--armed"
          role="status"
          data-testid="arrangement-armed-summary"
          data-armed-count={armedTracks.length}
        >
          <span>
            Armed:{" "}
            {armedTracks
              .map(
                (track) =>
                  `${track.name} (${track.recordMode === "midi" ? (track.overdub ? "MIDI · overdub" : "MIDI · replace") : "Audio"})`,
              )
              .join(", ")}
            {loopEnabled
              ? " · Loop record: MIDI appends or replaces per track; audio keeps the latest pass"
              : ""}
          </span>
        </div>
      ) : null}
    </div>
  );
}
