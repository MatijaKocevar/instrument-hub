import { variantClass } from "../../../class-variants";
import type { ReactElement } from "react";

import type {
  ArrangementLaneTrack,
  TrackRecordMode,
} from "../types/arrangement-types";
import {
  formatRecordingDuration,
  overdubDisabledReason,
  type RecordingPhase,
  type RecordingTrackPreview,
} from "../utils/recording-model";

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
      className="flex items-center gap-[4px] min-w-[0] arrangement-record-options"
      data-testid="arrangement-record-options"
      data-track-index={track.index}
    >
      <label className="inline-flex items-center gap-[3px] min-w-[0] arrangement-record-options__mode">
        <span className="text-[var(--ih-muted)] text-[9px] font-semibold tracking-[0.02em] whitespace-nowrap max-[900px]:hidden arrangement-record-options__label">
          Mode
        </span>
        <select
          className="h-[22px] p-[1px_3px] [border:1px_solid_var(--ih-border)] rounded-[4px] [background:var(--ih-inset)] text-[var(--ih-text)] [font:inherit] text-[10px] cursor-pointer [&:hover:not(:disabled)]:[border-color:var(--ih-border-strong)] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:-outline-offset-[1px] [&:disabled]:cursor-not-allowed [&:disabled]:opacity-[0.5] [&_option]:[background:var(--ih-panel)] [&_option]:text-[var(--ih-text)] arrangement-recording-select"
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
        className={`flex-none h-[22px] p-[1px_5px] [border:1px_solid_var(--ih-border)] rounded-[4px] [background:transparent] text-[var(--ih-muted)] [font:inherit] text-[9px] font-semibold whitespace-nowrap cursor-pointer [&:hover:not(:disabled)]:[border-color:var(--ih-border-strong)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:disabled]:cursor-not-allowed [&:disabled]:opacity-[0.45] max-[900px]:p-[1px_4px] max-[900px]:text-[8px] arrangement-overdub${track.overdub ? " [border-color:rgb(224_160_60_/_55%)] [background:rgb(224_160_60_/_12%)] text-[#f0cd8e] arrangement-overdub--on" : " border-dashed arrangement-overdub--off"}`}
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
          className={`inline-flex items-center gap-[3px] min-w-[0] flex-[1] overflow-hidden text-[#f0b3b3] [font-family:var(--ih-mono)] text-[9px] [font-variant-numeric:tabular-nums] whitespace-nowrap arrangement-track-live ${variantClass("arrangement-track-live--", activePhase)} arrangement-track-live--${activePhase}`}
          data-testid="arrangement-track-live"
          data-track-index={track.index}
          data-track-id={track.id}
          data-state={activePhase}
          data-length-ticks={liveLength}
          data-note-count={preview?.noteCount ?? 0}
          data-audio-level={(preview?.audioLevel ?? 0).toFixed(3)}
          title={`${track.name}: ${liveLabel}`}
        >
          <span
            className="w-[6px] h-[6px] flex-none rounded-[999px] [background:#e05d5d] shadow-[0_0_6px_rgb(224_93_93_/_75%)] animate-[arrangement-pulse_1s_ease-in-out_infinite] [.arrangement-track-live--count-in_&]:[background:var(--ih-warning)] [.arrangement-track-live--count-in_&]:shadow-none [.arrangement-track-live--finalizing_&]:[background:var(--ih-warning)] [.arrangement-track-live--finalizing_&]:shadow-none motion-reduce:animate-none arrangement-track-live__dot"
            aria-hidden="true"
          />
          <span className="overflow-hidden text-ellipsis arrangement-track-live__label">
            {liveLabel}
          </span>
        </span>
      ) : null}
    </div>
  );
}
