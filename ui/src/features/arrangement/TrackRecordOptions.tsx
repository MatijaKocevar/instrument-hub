import type { ReactElement } from "react";

import type { ArrangementLaneTrack, TrackRecordMode } from "./arrangementTypes";
import {
  formatRecordingDuration,
  overdubDisabledReason,
  type RecordingPhase,
  type RecordingTrackPreview,
} from "./recordingModel";

interface TrackRecordOptionsProps {
  readonly track: ArrangementLaneTrack;
  readonly disabledReason: string | null;
  readonly busy: boolean;
  readonly phase: RecordingPhase;
  readonly ppq: number;
  readonly bpm: number;
  readonly preview: RecordingTrackPreview | undefined;
  readonly onPatch: (patch: {
    recordMode?: TrackRecordMode;
    overdub?: boolean;
  }) => void;
}

export function TrackRecordOptions({
  track,
  disabledReason,
  busy,
  phase,
  ppq,
  bpm,
  preview,
  onPatch,
}: TrackRecordOptionsProps): ReactElement {
  const locked = disabledReason !== null || busy;
  const overdubReason = overdubDisabledReason(track, disabledReason);
  const overdubLocked = locked || overdubReason !== null;
  const activePhase =
    phase === "count-in" || phase === "recording" || phase === "finalizing"
      ? phase
      : null;
  const showLive =
    activePhase !== null && preview !== undefined && preview.armed;
  const liveLength = preview?.liveLengthTicks ?? 0;
  let liveLabel = "";

  if (activePhase === "count-in") liveLabel = "Count-in";
  else if (activePhase === "finalizing") liveLabel = "Finalizing";
  else if (activePhase === "recording")
    liveLabel = `REC ${formatRecordingDuration(liveLength, ppq, bpm)}`;

  return (
    <div
      className="arrangement-record-options"
      data-testid="arrangement-record-options"
      data-track-index={track.index}
    >
      <label className="arrangement-record-options__mode">
        <span className="arrangement-record-options__label">Mode</span>
        <select
          className="arrangement-recording-select"
          data-testid="arrangement-record-mode"
          data-track-index={track.index}
          data-track-id={track.id}
          aria-label={`Record mode for ${track.name}`}
          title={disabledReason ?? "Track record mode"}
          value={track.recordMode}
          disabled={locked}
          onChange={(event) => {
            const value = event.currentTarget.value;
            onPatch({ recordMode: value === "audio" ? "audio" : "midi" });
          }}
        >
          <option value="midi">MIDI</option>
          <option value="audio">Audio</option>
        </select>
      </label>
      <button
        type="button"
        className={`arrangement-overdub${track.overdub ? " arrangement-overdub--on" : " arrangement-overdub--off"}`}
        data-testid="arrangement-overdub-toggle"
        data-track-index={track.index}
        data-track-id={track.id}
        data-overdub={track.overdub ? "true" : "false"}
        aria-label={`Loop recording overdub for ${track.name}`}
        aria-pressed={track.overdub}
        title={
          overdubReason ??
          "Loop recording: overdub keeps notes across passes; replace clears the take on each loop wrap"
        }
        disabled={overdubLocked}
        onClick={() => {
          onPatch({ overdub: !track.overdub });
        }}
      >
        {track.overdub ? "Overdub" : "Replace"}
      </button>
      {showLive ? (
        <span
          className={`arrangement-track-live arrangement-track-live--${activePhase}`}
          data-testid="arrangement-track-live"
          data-track-index={track.index}
          data-track-id={track.id}
          data-state={activePhase}
          data-length-ticks={liveLength}
          data-note-count={preview?.noteCount ?? 0}
          data-audio-level={(preview?.audioLevel ?? 0).toFixed(3)}
          title={`${track.name}: ${liveLabel}`}
        >
          <span className="arrangement-track-live__dot" aria-hidden="true" />
          <span className="arrangement-track-live__label">{liveLabel}</span>
        </span>
      ) : null}
    </div>
  );
}
