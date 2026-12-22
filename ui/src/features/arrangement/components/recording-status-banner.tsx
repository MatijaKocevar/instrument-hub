import type { ReactElement } from "react";

import type { ControlRecordingState } from "../../../api/client";
import type { ArrangementLaneTrack } from "../types/arrangement-types";
import {
  isRecordingBusyPhase,
  type RecordingPhase,
} from "../utils/recording-model";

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
      className="flex flex-col gap-[4px] arrangement-status"
      data-testid="arrangement-recording-status"
    >
      {error.length > 0 ? (
        <div
          className="flex items-center justify-between gap-[var(--ih-space-2)] p-[6px_10px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-panel)] text-[var(--ih-muted)] text-[12px] arrangement-banner [border-color:rgb(217_97_97_/_50%)] [background:var(--ih-danger-soft)] text-[var(--ih-danger-text)] arrangement-banner--error"
          role="alert"
          data-testid="arrangement-recording-error"
        >
          <span>Recording error: {error}</span>
        </div>
      ) : null}

      {phase === "finalizing" ? (
        <div
          className="flex items-center justify-between gap-[var(--ih-space-2)] p-[6px_10px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-panel)] text-[var(--ih-muted)] text-[12px] arrangement-banner [border-color:rgb(214_166_60_/_45%)] [background:var(--ih-warning-soft)] text-[var(--ih-warning-text)] justify-start arrangement-banner--finalizing"
          role="status"
          data-testid="arrangement-recording-finalizing"
        >
          <span
            className="w-[12px] h-[12px] flex-none [border:2px_solid_rgb(232_207_151_/_35%)] [border-top-color:var(--ih-warning-text)] rounded-[999px] animate-[arrangement-spin_0.8s_linear_infinite] motion-reduce:animate-none arrangement-banner__spinner"
            aria-hidden="true"
          />
          <span>Finalizing recording — writing clips and media…</span>
        </div>
      ) : null}

      {showWarning ? (
        <div
          className="flex items-center justify-between gap-[var(--ih-space-2)] p-[6px_10px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-panel)] text-[var(--ih-muted)] text-[12px] arrangement-banner [border-color:rgb(214_166_60_/_45%)] [background:var(--ih-warning-soft)] text-[var(--ih-warning-text)] arrangement-banner--warming"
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
          className="flex items-center justify-between gap-[var(--ih-space-2)] p-[6px_10px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-panel)] text-[var(--ih-muted)] text-[12px] arrangement-banner [border-color:rgb(217_97_97_/_38%)] [background:rgb(217_97_97_/_8%)] text-[#e6b3b3] arrangement-banner--armed"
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
