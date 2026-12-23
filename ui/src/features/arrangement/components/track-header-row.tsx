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
    "[&[data-effect-drop-over=true]]:[outline:2px_solid_var(--ih-accent-bright)] [&[data-effect-drop-over=true]]:-outline-offset-[2px]",
  ]
    .filter((entry) => entry.length > 0)
    .join(" ");
  const style = {
    "--track-colour": track.colour,
    ...(collapsed
      ? {
          height: "var(--arrangement-collapsed-height, 32px)",
          flexBasis: "var(--arrangement-collapsed-height, 32px)",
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
      onClick={(event) => {
        const target = event.target as HTMLElement | null;

        if (target !== null && target.closest("button") !== null) return;

        onSelectTrack(track.index);
      }}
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
          {collapsed ? null : (
            <span className="overflow-hidden text-[var(--ih-dim)] text-[9px] text-ellipsis whitespace-nowrap max-[900px]:hidden arrangement-track-header__meta">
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
          className={`grid [place-items:center] h-[18px] min-w-[26px] flex-none p-[0_4px] rounded-[3px] [border:1px_solid_var(--ih-border-strong)] [background:var(--ih-panel-raised)] [font-family:var(--ih-mono)] text-[8px] font-bold leading-[1] cursor-pointer [&:hover:not(:disabled)]:[border-color:var(--ih-accent)] [&:disabled]:cursor-not-allowed [&:disabled]:opacity-[0.35] arrangement-track-header__monitor${track.armed && track.monitored ? " [border-color:var(--ih-success)] text-[var(--ih-success)]" : " text-[var(--ih-dim)]"}`}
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
          className={`inline-flex items-center gap-[3px] h-[18px] min-w-[32px] flex-none p-[0_5px] [border:1px_solid_var(--ih-border-strong)] rounded-[3px] [background:var(--ih-panel-raised)] text-[8px] font-bold leading-[1] tracking-[0.04em] cursor-pointer [&:hover:not(:disabled)]:[border-color:#e05d5d] [&:disabled]:cursor-not-allowed [&:disabled]:opacity-[0.35] arrangement-track-header__arm${track.armed ? " [border-color:#e05d5d] [background:var(--ih-danger-soft)] text-[#ffd6d6] shadow-[0_0_8px_rgb(217_97_97_/_35%)] arrangement-arm--armed" : " text-[var(--ih-muted)]"}`}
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
          className="inline-grid [place-items:center] w-[18px] h-[18px] flex-none p-[0] [border:1px_solid_var(--ih-border)] rounded-[3px] [background:var(--ih-panel-raised)] text-[var(--ih-muted)] [font:inherit] leading-[0] cursor-pointer [&:hover]:[border-color:var(--ih-border-strong)] [&:hover]:[color:var(--ih-text-bright)] arrangement-track-header__collapse"
          data-testid="arrangement-collapse-track"
          data-track-index={track.index}
          aria-label={
            collapsed ? `Expand ${track.name}` : `Collapse ${track.name}`
          }
          aria-expanded={!collapsed}
          title={collapsed ? "Expand track" : "Collapse track"}
          onClick={(event) => {
            event.stopPropagation();
            onToggleCollapse(track.id);
          }}
        >
          <svg
            viewBox="0 0 10 10"
            width="10"
            height="10"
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
