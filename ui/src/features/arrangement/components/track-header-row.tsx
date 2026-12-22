import { utilityClasses } from "../../../class-variants";
import type { CSSProperties, ReactElement } from "react";

import type { ControlMidiState, ControlTrack } from "../../../api/client";
import { InlineRenameInput, useInlineRename } from "../../rename";
import type {
  ArrangementEngineSummary,
  ArrangementLaneTrack,
} from "../types/arrangement-types";
import { MidiActivityIndicator } from "./midi-activity-indicator";
import { MidiRouteSelect } from "./midi-route-select";
import {
  trackRecordingDisabledReason,
  type RecordingPhase,
  type RecordingTrackPreview,
} from "../utils/recording-model";
import { TrackArmButton } from "./track-arm-button";
import { TrackMixControls } from "./track-mix-controls";
import { TrackRecordOptions } from "./track-record-options";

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
      className={utilityClasses(classes)}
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
      <div className="flex items-center gap-[6px] min-w-[0] arrangement-track-header__top">
        <span
          className="[.arrangement-track-header--recording_&]:[background:#e05d5d] [.arrangement-track-header--recording_&]:shadow-[0_0_8px_rgb(224_93_93_/_65%)] [.arrangement-track-header--silent_&]:opacity-[0.55] [.arrangement-track-header--silent_&]:[background:var(--ih-dim)] [.arrangement-track-header--silent_&]:shadow-none absolute top-[0] bottom-[0] left-[0] w-[4px] [background:var(--track-colour,_var(--ih-border-strong))] arrangement-track-header__stripe"
          aria-hidden="true"
        />
        <div className="[.arrangement-track-header--silent_&]:opacity-[0.55] flex flex-[1] flex-col min-w-[0] leading-[1.2] arrangement-track-header__identity">
          {rename.editing ? (
            <InlineRenameInput
              className="flex min-w-[0] arrangement-rename"
              inputClassName="w-[100%] min-w-[0] h-[21px] p-[1px_5px] [border:1px_solid_var(--ih-border-strong)] rounded-[4px] [background:var(--ih-inset)] text-[var(--ih-text-bright)] [font:inherit] text-[13px] [&:focus]:[border-color:var(--ih-accent)] [&:focus]:outline-none arrangement-rename__input"
              testId="arrangement-track-rename-input"
              value={rename.draft}
              ariaLabel={`Track name for ${track.name}`}
              onValueChange={rename.setDraft}
              onSave={rename.save}
              onCancel={rename.cancel}
            />
          ) : (
            <span
              className="overflow-hidden text-[var(--ih-text-bright)] text-[13px] font-semibold text-ellipsis whitespace-nowrap arrangement-track-header__name cursor-text [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:outline-offset-[1px] arrangement-track-header__name--editable"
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
          <span className="overflow-hidden text-[var(--ih-dim)] text-[9px] text-ellipsis whitespace-nowrap max-[900px]:hidden arrangement-track-header__meta">
            T{String(track.index + 1).padStart(2, "0")} ·{" "}
            {track.empty ? "Empty" : track.instrumentName}
          </span>
        </div>
        <MidiActivityIndicator activity={track.midiActivity} />
      </div>

      <div className="flex items-center gap-[5px] min-w-[0] arrangement-track-header__controls">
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
        <div className="flex items-baseline gap-[5px] min-w-[0] overflow-hidden arrangement-track-header__hints">
          {sharedWith.length > 0 ? (
            <span
              className="flex-auto min-w-[0] overflow-hidden text-[#e2bf74] text-[9px] leading-[1.1] text-ellipsis whitespace-nowrap arrangement-shared"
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
              className="flex-none overflow-hidden text-[#d0b585] text-[9px] leading-[1.1] text-ellipsis whitespace-nowrap arrangement-track-header__hint"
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
          className="overflow-hidden text-[var(--ih-danger-text)] text-[9px] leading-[1.1] text-ellipsis whitespace-nowrap arrangement-track-header__error"
          title={track.engineError}
        >
          {track.engineError || "Instrument error"}
        </span>
      ) : null}
    </div>
  );
}
