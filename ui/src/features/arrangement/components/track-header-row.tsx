import { utilityClasses } from "../../../class-variants";
import { memo } from "react";
import type { CSSProperties, ReactElement } from "react";

import { InlineRenameInput, useInlineRename } from "../../rename";
import { useEffectDropTarget, type EffectDragPayload } from "../../grid";
import type { ArrangementLaneTrack } from "../types/arrangement-types";
import { MidiActivityIndicator } from "./midi-activity-indicator";
import { sameTrack } from "./prop-equality";
import type {
  RecordingPhase,
  RecordingTrackPreview,
} from "../utils/recording-model";
import { TrackMixControls } from "./track-mix-controls";

interface TrackHeaderRowProps {
  readonly track: ArrangementLaneTrack;
  readonly phase: RecordingPhase;
  readonly preview: RecordingTrackPreview | undefined;
  readonly collapsed: boolean;
  readonly onToggleCollapse: (trackId: string) => void;
  readonly onToggleArm: (trackId: string, armed: boolean) => void;
  readonly onToggleMonitor: (trackId: string, monitored: boolean) => void;
  readonly onDropEffect?: (slot: number, payload: EffectDragPayload) => void;
  readonly onSelectTrack: (index: number) => void;
  readonly onRenameTrack: (index: number, name: string) => void;
  readonly onSetTrackMute: (slot: number, muted: boolean) => void;
  readonly onSetTrackSolo: (slot: number, solo: boolean) => void;
  readonly onSetTrackVolume?: (index: number, gain: number) => void;
  readonly onPanChange?: (slot: number, pan: number) => void;
}

function TrackHeaderRowComponent({
  track,
  phase,
  collapsed,
  onToggleCollapse,
  onToggleArm,
  onToggleMonitor,
  onDropEffect,
  onSelectTrack,
  onRenameTrack,
  onSetTrackMute,
  onSetTrackSolo,
  onSetTrackVolume,
  onPanChange,
}: TrackHeaderRowProps): ReactElement {
  const recordingLive =
    (phase === "count-in" || phase === "recording" || phase === "finalizing") &&
    track.armed;
  const rename = useInlineRename(track.name, (name) => {
    onRenameTrack(track.index, name);
  });
  const dropRef = useEffectDropTarget<HTMLDivElement>((payload) => {
    onDropEffect?.(track.slot, payload);
  });
  const classes = [
    "arrangement-track-header",
    track.armed ? "arrangement-track-header--armed" : "",
    recordingLive ? "arrangement-track-header--recording" : "",
    track.selected ? "arrangement-track-header--selected" : "",
    track.mute ? "arrangement-track-header--muted" : "",
    track.solo ? "arrangement-track-header--soloed" : "",
    !track.audible ? "arrangement-track-header--silent" : "",
    collapsed ? "arrangement-track-header--collapsed" : "",
    "[&[data-effect-drop-over=true]]:[outline:1px_solid_var(--ab-orange)] [&[data-effect-drop-over=true]]:-outline-offset-[1px]",
  ]
    .filter((entry) => entry.length > 0)
    .join(" ");
  const style = {
    "--track-colour": track.colour,
    ...(collapsed
      ? {
          height: "var(--arrangement-collapsed-height, 24px)",
          flexBasis: "var(--arrangement-collapsed-height, 24px)",
        }
      : {}),
  } as CSSProperties;

  return (
    <div
      ref={dropRef}
      data-effect-drop-target="true"
      className={utilityClasses(classes)}
      style={style}
      data-testid="arrangement-track-header"
      data-track-index={track.index}
      data-track-id={track.id}
      data-colour={track.colour}
      data-collapsed={collapsed ? "true" : "false"}
      data-armed={track.armed ? "true" : "false"}
      data-record-mode={track.recordMode}
      data-overdub={track.overdub ? "true" : "false"}
      data-selected={track.selected ? "true" : "false"}
      data-muted={track.mute ? "true" : "false"}
      data-soloed={track.solo ? "true" : "false"}
      data-audible={track.audible ? "true" : "false"}
      data-gain={track.gain.toFixed(6)}
      data-db={track.volumeDb.toFixed(1)}
      data-help-title={track.name}
      data-help-body={`Track ${String(track.index + 1)}. Click to select, double-click the name to rename, or drag an effect from the browser onto the header.`}
      onClick={(event) => {
        const target = event.target as HTMLElement | null;

        if (target !== null && target.closest("button") !== null) return;

        onSelectTrack(track.index);
      }}
    >
      <div className="flex h-[18px] flex-none items-center gap-[3px] min-w-[0] arrangement-track-header__top">
        <span
          className="[.arrangement-track-header--recording_&]:[background:var(--ab-red)] [.arrangement-track-header--silent_&]:opacity-[0.45] [.arrangement-track-header--silent_&]:[background:var(--ab-dim)] absolute top-[0] bottom-[0] left-[0] w-[3px] [background:var(--track-colour,_var(--ab-line-soft))] arrangement-track-header__stripe"
          aria-hidden="true"
        />
        <div className="[.arrangement-track-header--silent_&]:opacity-[0.55] flex flex-[1] flex-col min-w-[0] leading-[1.1] arrangement-track-header__identity">
          {rename.editing ? (
            <div
              className="flex min-w-[0] flex-1 arrangement-rename"
              data-help="Type a new track name and press Enter to save, or Escape to cancel."
            >
              <InlineRenameInput
                className="flex min-w-[0] flex-1"
                inputClassName="w-[100%] min-w-[0] h-[18px] p-[1px_4px] [border:1px_solid_var(--ab-line-soft)] rounded-[1px] [background:var(--ab-deep)] text-[var(--ab-text-bright)] [font:inherit] text-[11px] [&:focus]:[border-color:var(--ab-orange)] [&:focus]:outline-none arrangement-rename__input"
                testId="arrangement-track-rename-input"
                value={rename.draft}
                ariaLabel={`Track name for ${track.name}`}
                onValueChange={rename.setDraft}
                onSave={rename.save}
                onCancel={rename.cancel}
              />
            </div>
          ) : (
            <span
              className="overflow-hidden text-[11px] font-bold leading-[11px] text-[var(--ab-text-bright)] text-ellipsis whitespace-nowrap arrangement-track-header__name cursor-text [&:focus-visible]:[outline:1px_solid_var(--ab-orange)] arrangement-track-header__name--editable"
              data-testid="arrangement-track-name"
              role="button"
              tabIndex={0}
              aria-label={`Rename ${track.name}`}
              title={`${track.name} · double-click to rename`}
              data-help="Double-click or press Enter to rename this track."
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
          {collapsed ? null : (
            <span className="overflow-hidden text-[9px] leading-[9px] text-[var(--ab-dim)] text-ellipsis whitespace-nowrap max-[900px]:hidden arrangement-track-header__meta">
              T{String(track.index + 1).padStart(2, "0")} ·{" "}
              {track.empty ? "Empty" : track.instrumentName}
            </span>
          )}
        </div>
        <MidiActivityIndicator
          activity={track.midiActivity}
          slot={track.slot}
        />
        <button
          type="button"
          className={`grid [place-items:center] h-[18px] min-w-[24px] flex-none p-[0_3px] border border-[var(--ab-line)] bg-[#3b3b3b] [font-family:var(--ih-mono)] text-[9px] font-bold leading-none hover:border-[var(--ab-line-soft)] hover:text-[var(--ab-text-bright)] disabled:cursor-not-allowed disabled:opacity-35 arrangement-track-header__monitor${track.armed && track.monitored ? " !border-[var(--ab-green)] !text-[var(--ab-green)]" : " text-[var(--ab-dim)]"}`}
          data-testid="arrangement-monitor"
          data-track-index={track.index}
          data-track-id={track.id}
          data-monitored={track.monitored ? "true" : "false"}
          aria-label={
            track.monitored
              ? `Disable monitoring for ${track.name}`
              : `Enable monitoring for ${track.name}`
          }
          aria-pressed={track.monitored}
          title={
            !track.armed
              ? "Arm this track to monitor live input"
              : track.monitored
                ? "Input monitoring on"
                : "Input monitoring off"
          }
          data-help="Toggle live input monitoring for this track once it is armed."
          disabled={track.empty || !track.armed}
          onClick={(event) => {
            event.stopPropagation();
            onToggleMonitor(track.id, !track.monitored);
          }}
        >
          MON
        </button>
        <button
          type="button"
          className={`inline-flex items-center gap-[2px] h-[18px] min-w-[30px] flex-none p-[0_4px] border border-[var(--ab-line)] bg-[#3b3b3b] text-[9px] font-bold leading-none tracking-[0.04em] cursor-pointer hover:border-[var(--ab-red)] hover:text-[var(--ab-text-bright)] disabled:cursor-not-allowed disabled:opacity-35 arrangement-track-header__arm${track.armed ? " !border-[var(--ab-red)] !bg-[var(--ab-red)] !text-[#191919] hover:!border-[var(--ab-red)] hover:!text-[#191919] arrangement-arm--armed" : " text-[var(--ab-muted)]"}`}
          data-testid="arrangement-arm"
          data-track-index={track.index}
          data-track-id={track.id}
          data-armed={track.armed ? "true" : "false"}
          aria-label={
            track.armed ? `Disarm ${track.name}` : `Arm ${track.name}`
          }
          aria-pressed={track.armed}
          title={
            track.armed
              ? `Disarm ${track.name}`
              : `Arm ${track.name} for recording`
          }
          data-help={
            track.armed
              ? "Disarm this track so recording will not capture it."
              : "Arm this track so recording captures MIDI or audio into it."
          }
          disabled={track.empty}
          onClick={(event) => {
            event.stopPropagation();
            onToggleArm(track.id, !track.armed);
          }}
        >
          <span aria-hidden="true">●</span>
          <span>ARM</span>
        </button>
        <button
          type="button"
          className="inline-grid [place-items:center] w-[18px] h-[18px] flex-none p-[0] border border-[var(--ab-line)] rounded-[1px] bg-[#3b3b3b] text-[var(--ab-muted)] hover:border-[var(--ab-line-soft)] hover:text-[var(--ab-text-bright)] arrangement-track-header__collapse"
          data-testid="arrangement-collapse-track"
          data-track-index={track.index}
          aria-label={
            collapsed ? `Expand ${track.name}` : `Collapse ${track.name}`
          }
          aria-expanded={!collapsed}
          title={collapsed ? "Expand track" : "Collapse track"}
          data-help={
            collapsed
              ? "Expand this track header to show its mixer controls."
              : "Collapse this track header to a single compact row."
          }
          onClick={(event) => {
            event.stopPropagation();
            onToggleCollapse(track.id);
          }}
        >
          <svg
            viewBox="0 0 10 10"
            width="9"
            height="9"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="block"
          >
            {collapsed ? (
              <path d="M3.5 2.2L6.8 5L3.5 7.8" />
            ) : (
              <path d="M2.2 3.5L5 6.8L7.8 3.5" />
            )}
          </svg>
        </button>
      </div>

      {collapsed ? null : (
        <TrackMixControls
          track={track}
          onSetTrackMute={onSetTrackMute}
          onSetTrackSolo={onSetTrackSolo}
          {...(onSetTrackVolume !== undefined ? { onSetTrackVolume } : {})}
          {...(onPanChange !== undefined ? { onPanChange } : {})}
        />
      )}
    </div>
  );
}

function areTrackHeaderRowPropsEqual(
  previous: TrackHeaderRowProps,
  next: TrackHeaderRowProps,
): boolean {
  return (
    previous.phase === next.phase &&
    previous.collapsed === next.collapsed &&
    sameTrack(previous.track, next.track) &&
    previous.onToggleCollapse === next.onToggleCollapse &&
    previous.onToggleArm === next.onToggleArm &&
    previous.onToggleMonitor === next.onToggleMonitor &&
    previous.onDropEffect === next.onDropEffect &&
    previous.onSelectTrack === next.onSelectTrack &&
    previous.onRenameTrack === next.onRenameTrack &&
    previous.onSetTrackMute === next.onSetTrackMute &&
    previous.onSetTrackSolo === next.onSetTrackSolo &&
    previous.onSetTrackVolume === next.onSetTrackVolume &&
    previous.onPanChange === next.onPanChange
  );
}

export const TrackHeaderRow = memo(
  TrackHeaderRowComponent,
  areTrackHeaderRowPropsEqual,
);
