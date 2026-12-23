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
        <span className="text-[9px] font-semibold tracking-[0.02em] whitespace-nowrap text-[var(--ab-muted)] max-[900px]:hidden arrangement-record-options__label">
          Mode
        </span>
        <select
          className="h-[21px] border border-[var(--ab-line)] bg-[var(--ab-deep)] px-[3px] text-[10px] text-[var(--ab-text)] outline-none cursor-pointer hover:border-[var(--ab-line-soft)] focus-visible:border-[var(--ab-orange)] disabled:cursor-not-allowed disabled:opacity-50 [&_option]:bg-[var(--ab-row)] [&_option]:text-[var(--ab-text)] arrangement-recording-select"
          data-testid="arrangement-record-mode"
          data-track-index={track.index}
          data-track-id={track.id}
          aria-label={`Record mode for ${track.name}`}
          title={disabledReason ?? "Track record mode"}
          data-help="Choose whether this track records MIDI or audio."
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
        className={`h-[21px] flex-none px-[5px] text-[9px] font-semibold whitespace-nowrap leading-none cursor-pointer hover:border-[var(--ab-line-soft)] hover:text-[var(--ab-text-bright)] disabled:cursor-not-allowed disabled:opacity-45 max-[900px]:px-[4px] max-[900px]:text-[8px] arrangement-overdub${track.overdub ? " border border-[var(--ab-orange)] bg-[#3a2a15] text-[var(--ab-orange-bright)] arrangement-overdub--on" : " border border-dashed border-[var(--ab-line-soft)] bg-transparent text-[var(--ab-muted)] arrangement-overdub--off"}`}
        data-testid="arrangement-overdub-toggle"
        data-track-index={track.index}
        data-track-id={track.id}
        data-overdub={track.overdub ? "true" : "false"}
        aria-label={`Loop recording overdub for ${track.name}`}
        aria-pressed={track.overdub}
        data-help={
          overdubReason ??
          "Toggle loop recording behavior: overdub keeps notes across passes, replace clears the take each loop."
        }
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
          className={`inline-flex min-w-[0] flex-[1] items-center gap-[3px] overflow-hidden whitespace-nowrap text-[var(--ab-red)] [font-family:var(--ih-mono)] text-[9px] [font-variant-numeric:tabular-nums] arrangement-track-live ${variantClass("arrangement-track-live--", activePhase)} arrangement-track-live--${activePhase}`}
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
            className="h-[5px] w-[5px] flex-none rounded-[999px] bg-[var(--ab-red)] animate-[arrangement-pulse_1s_ease-in-out_infinite] [.arrangement-track-live--count-in_&]:bg-[var(--ab-yellow)] [.arrangement-track-live--finalizing_&]:bg-[var(--ab-yellow)] motion-reduce:animate-none arrangement-track-live__dot"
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
