import type { ReactElement } from "react";

import type { ArrangementLaneTrack } from "../types/arrangement-types";
import type { EffectDragPayload } from "../../grid";
import type {
  RecordingPhase,
  RecordingTrackPreview,
} from "../utils/recording-model";
import { TrackHeaderRow } from "./track-header-row";

interface TrackHeaderColumnProps {
  readonly tracks: readonly ArrangementLaneTrack[];
  readonly phase: RecordingPhase;
  readonly previews: ReadonlyMap<string, RecordingTrackPreview>;
  readonly collapsedTrackIds: ReadonlySet<string>;
  readonly onToggleCollapse: (trackId: string) => void;
  readonly onToggleArm: (trackId: string, armed: boolean) => void;
  readonly onToggleMonitor: (trackId: string, monitored: boolean) => void;
  readonly onSelectTrack: (index: number) => void;
  readonly onDropEffect?: (slot: number, payload: EffectDragPayload) => void;
  readonly onRenameTrack: (index: number, name: string) => void;
  readonly onSetTrackMute: (slot: number, muted: boolean) => void;
  readonly onSetTrackSolo: (slot: number, solo: boolean) => void;
  readonly onSetTrackVolume?: (index: number, gain: number) => void;
  readonly onPanChange?: (slot: number, pan: number) => void;
}

export function TrackHeaderColumn({
  tracks,
  phase,
  previews,
  collapsedTrackIds,
  onToggleCollapse,
  onToggleArm,
  onToggleMonitor,
  onSelectTrack,
  onDropEffect,
  onRenameTrack,
  onSetTrackMute,
  onSetTrackSolo,
  onSetTrackVolume,
  onPanChange,
}: TrackHeaderColumnProps): ReactElement {
  return (
    <div
      className="flex flex-col min-w-[0] [border-right:1px_solid_var(--ih-border)] [background:var(--ih-panel)] max-[640px]:sticky max-[640px]:top-[0] max-[640px]:z-[8] max-[640px]:flex-none max-[640px]:flex-row max-[640px]:w-[100%] max-[640px]:max-w-[100%] max-[640px]:overflow-x-auto max-[640px]:overflow-y-hidden max-[640px]:[border-right:0] max-[640px]:[border-bottom:1px_solid_var(--ih-border)] max-[640px]:[scrollbar-width:thin] arrangement-headers"
      data-testid="arrangement-track-headers"
    >
      <div
        className="flex items-center justify-between gap-[6px] h-[var(--arrangement-ruler-height)] flex-[0_0_var(--arrangement-ruler-height)] p-[0_9px] [border-bottom:1px_solid_var(--ih-border)] [background:var(--ih-panel)] overflow-hidden max-[640px]:hidden arrangement-corner"
        data-testid="arrangement-corner"
      >
        <span className="text-[var(--ih-muted)] text-[10px] font-bold tracking-[0.1em] uppercase whitespace-nowrap arrangement-corner__title">
          Tracks
        </span>
        <span className="text-[var(--ih-dim)] text-[10px] whitespace-nowrap overflow-hidden text-ellipsis max-[900px]:hidden arrangement-corner__hint">
          Mix · Level
        </span>
      </div>

      {tracks.map((track) => (
        <TrackHeaderRow
          key={track.id}
          track={track}
          phase={phase}
          preview={previews.get(track.id)}
          collapsed={collapsedTrackIds.has(track.id)}
          onToggleCollapse={() => {
            onToggleCollapse(track.id);
          }}
          onToggleArm={onToggleArm}
          onToggleMonitor={onToggleMonitor}
          {...(onDropEffect !== undefined
            ? { onDropEffect: (payload: EffectDragPayload) => onDropEffect(track.slot, payload) }
            : {})}
          onSelectTrack={onSelectTrack}
          onRenameTrack={onRenameTrack}
          onSetTrackMute={onSetTrackMute}
          onSetTrackSolo={onSetTrackSolo}
          {...(onSetTrackVolume !== undefined ? { onSetTrackVolume } : {})}
          {...(onPanChange !== undefined ? { onPanChange } : {})}
        />
      ))}
    </div>
  );
}
