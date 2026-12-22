import type { CSSProperties, ReactElement } from "react";

import type { ControlMidiState, ControlTrack } from "../../api/client";
import { InlineRenameInput, useInlineRename } from "../rename";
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
import { TrackMixControls } from "./TrackMixControls";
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
  readonly onRenameTrack: (index: number, name: string) => void;
  readonly onSetTrackMute: (slot: number, muted: boolean) => void;
  readonly onSetTrackSolo: (slot: number, solo: boolean) => void;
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
  onRenameTrack,
  onSetTrackMute,
  onSetTrackSolo,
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
  const rename = useInlineRename(track.name, (name) => {
    onRenameTrack(track.index, name);
  });
  const classes = [
    "arrangement-track-header",
    track.armed ? "arrangement-track-header--armed" : "",
    recordingLive ? "arrangement-track-header--recording" : "",
    track.selected ? "arrangement-track-header--selected" : "",
    track.mute ? "arrangement-track-header--muted" : "",
    track.solo ? "arrangement-track-header--soloed" : "",
    !track.audible ? "arrangement-track-header--silent" : "",
  ]
    .filter((entry) => entry.length > 0)
    .join(" ");

  return (
    <div
      className={classes}
      data-testid="arrangement-track-header"
      data-track-index={track.index}
      data-track-id={track.id}
      data-colour={track.colour}
      data-engine-state={engineState}
      data-armed={track.armed ? "true" : "false"}
      data-record-mode={track.recordMode}
      data-overdub={track.overdub ? "true" : "false"}
      data-selected={track.selected ? "true" : "false"}
      data-muted={track.mute ? "true" : "false"}
      data-soloed={track.solo ? "true" : "false"}
      data-audible={track.audible ? "true" : "false"}
      data-gain={track.gain.toFixed(6)}
      data-db={track.volumeDb.toFixed(1)}
      style={{ "--track-colour": track.colour } as CSSProperties}
    >
      <div className="arrangement-track-header__top">
        <span className="arrangement-track-header__stripe" aria-hidden="true" />
        <div className="arrangement-track-header__identity">
          {rename.editing ? (
            <InlineRenameInput
              className="arrangement-rename"
              inputClassName="arrangement-rename__input"
              testId="arrangement-track-rename-input"
              value={rename.draft}
              ariaLabel={`Track name for ${track.name}`}
              onValueChange={rename.setDraft}
              onSave={rename.save}
              onCancel={rename.cancel}
            />
          ) : (
            <span
              className="arrangement-track-header__name arrangement-track-header__name--editable"
              data-testid="arrangement-track-name"
              role="button"
              tabIndex={0}
              aria-label={`Rename ${track.name}`}
              title={`${track.name} · double-click to rename`}
              onDoubleClick={(event) => {
                event.preventDefault();
                rename.start();
              }}
              onKeyDown={(event) => {
                if (
                  event.key !== "Enter" &&
                  event.key !== "F2" &&
                  event.key !== " "
                )
                  return;

                event.preventDefault();
                event.stopPropagation();
                rename.start();
              }}
            >
              {track.name}
            </span>
          )}
          <span className="arrangement-track-header__meta">
            T{String(track.index + 1).padStart(2, "0")} ·{" "}
            {track.empty ? "Empty" : track.instrumentName}
          </span>
        </div>
        <MidiActivityIndicator activity={track.midiActivity} />
      </div>

      <div className="arrangement-track-header__controls">
        <MidiRouteSelect
          trackIndex={track.index}
          trackName={track.name}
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

      <TrackMixControls
        track={track}
        onSetTrackMute={onSetTrackMute}
        onSetTrackSolo={onSetTrackSolo}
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
