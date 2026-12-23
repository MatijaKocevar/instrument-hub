import { utilityClasses } from "../../../class-variants";
import { memo, useMemo } from "react";
import type {
  CSSProperties,
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
  ReactElement,
} from "react";

import type {
  ControlArrangementAudioAsset,
  ControlArrangementClip,
  ControlWaveformPeak,
} from "../../../api/client";
import type { ArrangementLaneTrack } from "../types/arrangement-types";
import { ClipBlock } from "./clip-block";
import { ClipDragGhost } from "./clip-drag-ghost";
import {
  sameAudioAssets,
  sameClip,
  sameClipList,
  sameLaneTrack,
  samePeakRecord,
  sameRecordingPreview,
  sameStringArray,
  sameStringRecord,
  sameStringSet,
} from "./prop-equality";
import type { DropFeedback } from "../utils/clip-drag";
import {
  liveRecordingClipFor,
  type RecordingPhase,
  type RecordingTrackPreview,
} from "../utils/recording-model";
import { LiveRecordingClipSlot } from "../live-recording";

export interface LaneDragGhost {
  readonly clip: ControlArrangementClip;
  readonly startTick: number;
  readonly lengthTicks: number;
  readonly incompatible: boolean;
}

interface TrackLaneProps {
  readonly track: ArrangementLaneTrack;
  readonly clips: readonly ControlArrangementClip[];
  readonly ppq: number;
  readonly pixelsPerQuarter: number;
  readonly selectedClipIds: readonly string[];
  readonly draggingClipIds: ReadonlySet<string>;
  readonly trimmingClipId: string | null;
  readonly editingLocked: boolean;
  readonly collapsed: boolean;
  readonly dropFeedback: DropFeedback;
  readonly dragGhost: LaneDragGhost | null;
  readonly audioAssets: readonly ControlArrangementAudioAsset[];
  readonly peaks: Readonly<Record<string, readonly ControlWaveformPeak[]>>;
  readonly peakErrors: Readonly<Record<string, string>>;
  readonly recordingPhase: RecordingPhase;
  readonly recordingPreview: RecordingTrackPreview | undefined;
  readonly onClipPointerDown: (
    event: ReactPointerEvent<HTMLElement>,
    clip: ControlArrangementClip,
  ) => void;
  readonly onTrimPointerDown: (
    event: ReactPointerEvent<HTMLElement>,
    clip: ControlArrangementClip,
    edge: "start" | "end",
  ) => void;
  readonly onClipContextMenu: (
    event: ReactMouseEvent<HTMLElement>,
    clip: ControlArrangementClip,
  ) => void;
  readonly onLanePointerDown: (
    event: ReactPointerEvent<HTMLElement>,
    track: ArrangementLaneTrack,
  ) => void;
  readonly onLaneContextMenu: (
    event: ReactMouseEvent<HTMLElement>,
    track: ArrangementLaneTrack,
  ) => void;
  readonly onSelectClipKeyboard: (clipId: string) => void;
  readonly onClipDoubleClick: (
    event: ReactMouseEvent<HTMLElement>,
    clip: ControlArrangementClip,
  ) => void;
  readonly onLoadPeaks: (assetId: string) => void;
}

function TrackLaneComponent({
  track,
  clips,
  ppq,
  pixelsPerQuarter,
  selectedClipIds,
  draggingClipIds,
  trimmingClipId,
  editingLocked,
  collapsed,
  dropFeedback,
  dragGhost,
  audioAssets,
  peaks,
  peakErrors,
  recordingPhase,
  recordingPreview,
  onClipPointerDown,
  onTrimPointerDown,
  onClipContextMenu,
  onLanePointerDown,
  onLaneContextMenu,
  onSelectClipKeyboard,
  onClipDoubleClick,
  onLoadPeaks,
}: TrackLaneProps): ReactElement {
  const liveClip = liveRecordingClipFor(
    track,
    recordingPreview,
    recordingPhase,
  );
  const selectedSet = useMemo(
    () => new Set(selectedClipIds),
    [selectedClipIds],
  );
  const classes = [
    "arrangement-lane",
    track.empty ? "arrangement-lane--empty" : "",
    track.armed ? "arrangement-lane--armed" : "",
    liveClip !== null ? "arrangement-lane--recording" : "",
    track.mute ? "arrangement-lane--muted" : "",
    track.solo ? "arrangement-lane--soloed" : "",
    !track.audible ? "arrangement-lane--silent" : "",
    dropFeedback !== "neutral" ? `arrangement-lane--drop-${dropFeedback}` : "",
  ]
    .filter((entry) => entry.length > 0)
    .join(" ");

  return (
    <div
      className={utilityClasses(classes)}
      data-testid="arrangement-lane"
      data-track-index={track.index}
      data-track-id={track.id}
      data-colour={track.colour}
      data-clip-count={clips.length}
      data-armed={track.armed ? "true" : "false"}
      data-muted={track.mute ? "true" : "false"}
      data-soloed={track.solo ? "true" : "false"}
      data-audible={track.audible ? "true" : "false"}
      data-gain={track.gain.toFixed(6)}
      data-recording={liveClip !== null ? "true" : "false"}
      data-drop-state={dropFeedback}
      data-drop-disabled={
        dropFeedback === "disabled" || dropFeedback === "incompatible"
          ? "true"
          : "false"
      }
      data-collapsed={collapsed ? "true" : "false"}
      data-help-title={`${track.name} lane`}
      data-help-body="Drag across empty lane space to marquee-select clips, or right-click for paste actions."
      style={
        {
          "--track-colour": track.colour,
          ...(collapsed
            ? { height: "var(--arrangement-collapsed-height, 24px)" }
            : {}),
        } as CSSProperties
      }
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        onLanePointerDown(event, track);
      }}
      onContextMenu={(event) => {
        onLaneContextMenu(event, track);
      }}
    >
      <span
        className="max-[640px]:[.arrangement_&]:absolute max-[640px]:[.arrangement_&]:top-[3px] max-[640px]:[.arrangement_&]:left-[6px] max-[640px]:[.arrangement_&]:z-[6] max-[640px]:[.arrangement_&]:inline-flex max-[640px]:[.arrangement_&]:items-center max-[640px]:[.arrangement_&]:gap-[4px] max-[640px]:[.arrangement_&]:max-w-[calc(100%_-_12px)] max-[640px]:[.arrangement_&]:p-[1px_5px] max-[640px]:[.arrangement_&]:[border:1px_solid_var(--ab-line)] max-[640px]:[.arrangement_&]:[background:var(--ab-deep)] max-[640px]:[.arrangement_&]:text-[var(--ab-muted)] max-[640px]:[.arrangement_&]:text-[9px] max-[640px]:[.arrangement_&]:leading-[1.2] max-[640px]:[.arrangement_&]:pointer-events-none hidden arrangement-lane__label"
        aria-hidden="true"
      >
        <span className="max-[640px]:overflow-hidden max-[640px]:text-ellipsis max-[640px]:whitespace-nowrap arrangement-lane__label-name">
          {track.name}
        </span>
        {track.mute ? (
          <span className="max-[640px]:flex-none max-[640px]:text-[var(--ih-warning-text)] max-[640px]:font-bold max-[640px]:uppercase arrangement-lane__label-tag">
            Muted
          </span>
        ) : track.solo ? (
          <span className="max-[640px]:flex-none max-[640px]:text-[var(--ih-warning-text)] max-[640px]:font-bold max-[640px]:uppercase arrangement-lane__label-tag">
            Solo
          </span>
        ) : null}
      </span>
      {track.empty ? (
        <span
          className="absolute top-[50%] left-[10px] [transform:translateY(-50%)] text-[var(--ab-dim)] text-[10px] tracking-[0.04em] pointer-events-none arrangement-lane__empty"
          aria-hidden="true"
        >
          Empty track
        </span>
      ) : null}
      {clips.map((clip) => (
        <ClipBlock
          key={clip.id}
          clip={clip}
          trackColour={track.colour}
          ppq={ppq}
          pixelsPerQuarter={pixelsPerQuarter}
          selected={selectedSet.has(clip.id)}
          dragging={draggingClipIds.has(clip.id)}
          trimming={trimmingClipId === clip.id}
          editingLocked={editingLocked}
          audioAssets={audioAssets}
          peaks={clip.type === "audio" ? peaks[clip.assetId] : undefined}
          peakError={
            clip.type === "audio" ? (peakErrors[clip.assetId] ?? "") : ""
          }
          onPointerDown={onClipPointerDown}
          onTrimPointerDown={onTrimPointerDown}
          onContextMenu={onClipContextMenu}
          onKeyboardSelect={onSelectClipKeyboard}
          onDoubleClick={onClipDoubleClick}
          onLoadPeaks={onLoadPeaks}
        />
      ))}
      {dragGhost !== null ? (
        <ClipDragGhost
          clip={dragGhost.clip}
          trackColour={track.colour}
          ppq={ppq}
          pixelsPerQuarter={pixelsPerQuarter}
          startTick={dragGhost.startTick}
          incompatible={dragGhost.incompatible}
        />
      ) : null}
      <LiveRecordingClipSlot
        trackId={track.id}
        ppq={ppq}
        pixelsPerQuarter={pixelsPerQuarter}
        fallbackClip={liveClip}
        fallbackLive={recordingPhase === "recording"}
      />
    </div>
  );
}

function sameDragGhost(
  previous: LaneDragGhost | null,
  next: LaneDragGhost | null,
): boolean {
  if (previous === next) return true;
  if (previous === null || next === null) return false;

  return (
    previous.startTick === next.startTick &&
    previous.lengthTicks === next.lengthTicks &&
    previous.incompatible === next.incompatible &&
    sameClip(previous.clip, next.clip)
  );
}

function areTrackLanePropsEqual(
  previous: TrackLaneProps,
  next: TrackLaneProps,
): boolean {
  return (
    sameLaneTrack(previous.track, next.track) &&
    sameClipList(previous.clips, next.clips) &&
    previous.ppq === next.ppq &&
    previous.pixelsPerQuarter === next.pixelsPerQuarter &&
    sameStringArray(previous.selectedClipIds, next.selectedClipIds) &&
    sameStringSet(previous.draggingClipIds, next.draggingClipIds) &&
    previous.trimmingClipId === next.trimmingClipId &&
    previous.editingLocked === next.editingLocked &&
    previous.collapsed === next.collapsed &&
    previous.dropFeedback === next.dropFeedback &&
    sameDragGhost(previous.dragGhost, next.dragGhost) &&
    sameAudioAssets(previous.audioAssets, next.audioAssets) &&
    samePeakRecord(previous.peaks, next.peaks) &&
    sameStringRecord(previous.peakErrors, next.peakErrors) &&
    previous.recordingPhase === next.recordingPhase &&
    (previous.recordingPhase === "recording" ||
    previous.recordingPhase === "finalizing"
      ? sameRecordingPreview(previous.recordingPreview, next.recordingPreview)
      : true) &&
    previous.onClipPointerDown === next.onClipPointerDown &&
    previous.onTrimPointerDown === next.onTrimPointerDown &&
    previous.onClipContextMenu === next.onClipContextMenu &&
    previous.onLanePointerDown === next.onLanePointerDown &&
    previous.onLaneContextMenu === next.onLaneContextMenu &&
    previous.onSelectClipKeyboard === next.onSelectClipKeyboard &&
    previous.onClipDoubleClick === next.onClipDoubleClick &&
    previous.onLoadPeaks === next.onLoadPeaks
  );
}

export const TrackLane = memo(TrackLaneComponent, areTrackLanePropsEqual);
