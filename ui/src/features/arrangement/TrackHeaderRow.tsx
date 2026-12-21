import type { CSSProperties, ReactElement } from "react";

import type { ControlMidiState, ControlTrack } from "../../api/client";
import type {
  ArrangementEngineSummary,
  ArrangementLaneTrack,
} from "./arrangementTypes";
import { MidiActivityIndicator } from "./MidiActivityIndicator";
import { MidiRouteSelect } from "./MidiRouteSelect";
import {
  trackRecordingDisabledReason,
  type RecordingPhase,
  type RecordingTrackPreview,
} from "./recordingModel";
import { TrackArmButton } from "./TrackArmButton";
import { TrackRecordOptions } from "./TrackRecordOptions";

type RoutingSource = ControlMidiState["routingSources"][number];

interface TrackHeaderRowProps {
  readonly track: ArrangementLaneTrack;
  readonly sources: readonly RoutingSource[];
  readonly sharedWith: readonly string[];
  readonly engine: ArrangementEngineSummary;
  readonly phase: RecordingPhase;
  readonly ppq: number;
  readonly bpm: number;
  readonly preview: RecordingTrackPreview | undefined;
  readonly busy: boolean;
  readonly onSetMidiInput: (
    index: number,
    midiInput: NonNullable<ControlTrack["midiInput"]>,
  ) => Promise<boolean>;
  readonly onPatchTrack: (
    trackId: string,
    patch: {
      armed?: boolean;
      recordMode?: "midi" | "audio";
      overdub?: boolean;
    },
  ) => void;
}

export function TrackHeaderRow({
  track,
  sources,
  sharedWith,
  engine,
  phase,
  ppq,
  bpm,
  preview,
  busy,
  onSetMidiInput,
  onPatchTrack,
}: TrackHeaderRowProps): ReactElement {
  const engineState = track.engineError
    ? "error"
    : track.engineWarming
      ? "warming"
      : track.engineReady
        ? "ready"
        : "idle";
  const disabledReason = trackRecordingDisabledReason(track, engine, phase);
  const recordingLive =
    (phase === "count-in" || phase === "recording" || phase === "finalizing") &&
    track.armed;

  return (
    <div
      className={`arrangement-track-header${track.armed ? " arrangement-track-header--armed" : ""}${recordingLive ? " arrangement-track-header--recording" : ""}`}
      data-testid="arrangement-track-header"
      data-track-index={track.index}
      data-track-id={track.id}
      data-colour={track.colour}
      data-engine-state={engineState}
      data-armed={track.armed ? "true" : "false"}
      data-record-mode={track.recordMode}
      data-overdub={track.overdub ? "true" : "false"}
      style={{ "--track-colour": track.colour } as CSSProperties}
    >
      <div className="arrangement-track-header__top">
        <span className="arrangement-track-header__stripe" aria-hidden="true" />
        <span className="arrangement-track-header__identity">
          <span
            className="arrangement-track-header__name"
            data-testid="arrangement-track-name"
            title={track.name}
          >
            {track.name}
          </span>
          <span className="arrangement-track-header__meta">
            T{String(track.index + 1).padStart(2, "0")} ·{" "}
            {track.empty ? "Empty" : track.instrumentName}
          </span>
        </span>
        <MidiActivityIndicator activity={track.midiActivity} />
      </div>

      <div className="arrangement-track-header__controls">
        <MidiRouteSelect
          trackIndex={track.index}
          value={track.midiInput}
          sources={sources}
          onCommit={(value) => {
            void onSetMidiInput(track.index, value);
          }}
        />
        <TrackArmButton
          trackIndex={track.index}
          trackId={track.id}
          trackName={track.name}
          armed={track.armed}
          busy={busy}
          disabledReason={disabledReason}
          onToggle={() => {
            onPatchTrack(track.id, { armed: !track.armed });
          }}
        />
      </div>

      <TrackRecordOptions
        track={track}
        disabledReason={disabledReason}
        busy={busy}
        phase={phase}
        ppq={ppq}
        bpm={bpm}
        preview={preview}
        onPatch={(patch) => {
          onPatchTrack(track.id, patch);
        }}
      />

      {sharedWith.length > 0 || track.empty ? (
        <div className="arrangement-track-header__hints">
          {sharedWith.length > 0 ? (
            <span
              className="arrangement-shared"
              data-testid="arrangement-shared-route"
              data-track-index={track.index}
              title={`Shared route with ${sharedWith.join(", ")}`}
            >
              {sharedWith.length === 1
                ? `Shared with ${sharedWith[0] ?? "another track"}`
                : `Shared route · ${String(sharedWith.length)} tracks`}
            </span>
          ) : null}
          {track.empty ? (
            <span
              className="arrangement-track-header__hint"
              data-testid="arrangement-track-no-source"
              data-track-index={track.index}
              title={disabledReason ?? "No instrument or audio source"}
            >
              No source
            </span>
          ) : null}
        </div>
      ) : null}

      {engineState === "error" ? (
        <span
          className="arrangement-track-header__error"
          title={track.engineError}
        >
          {track.engineError || "Instrument error"}
        </span>
      ) : null}
    </div>
  );
}
