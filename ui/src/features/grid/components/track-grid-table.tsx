import type { ReactElement } from "react";

import type { EffectDragPayload } from "../utils/effect-drag";
import type { GridModel } from "../utils/model";
import { TrackGridRow } from "./track-grid-row";

export interface TrackGridActions {
  readonly onSelectTrack?: (index: number) => void;
  readonly onSetTrackVolume?: (index: number, gain: number) => void;
  readonly onRenameTrack?: (index: number, name: string) => void;
  readonly onPanChange?: (slot: number, pan: number) => void;
  readonly onMuteChange?: (slot: number, muted: boolean) => void;
  readonly onSoloChange?: (slot: number, solo: boolean) => void;
  readonly onDropEffect?: (trackIndex: number, payload: EffectDragPayload) => void;
}

export interface TrackGridTableProps extends TrackGridActions {
  readonly model: GridModel;
}

export function TrackGridTable({
  model,
  onSelectTrack,
  onSetTrackVolume,
  onRenameTrack,
  onPanChange,
  onMuteChange,
  onSoloChange,
  onDropEffect,
}: TrackGridTableProps): ReactElement {
  return (
    <div className="overflow-x-auto pb-[1px] [overscroll-behavior-x:contain] [scrollbar-width:thin] [-webkit-overflow-scrolling:touch] [.grid\_\_stage_>&]:flex-auto [.grid\_\_stage_>&]:min-w-[0] [.grid\_\_stage_>&]:h-[100%] [.app[data-route=grid]_&]:min-h-[0] [.app[data-route=grid]_&]:flex-auto [.app[data-route=grid]_&]:overflow-auto max-[900px]:[.app[data-route=grid]_&]:[scroll-snap-type:x_proximity] [.stage\_\_mixer_&]:flex-auto [.stage\_\_mixer_&]:min-w-[0] [.stage\_\_mixer_&]:overflow-auto grid__scroll">
      <div
        className="grid grid-cols-[repeat(8,_minmax(0,_1fr))] gap-[var(--ih-space-1)] min-w-[50rem] h-[100%] max-[900px]:grid-cols-[repeat(8,_minmax(8rem,_8rem))] max-[900px]:min-w-[max-content] track-grid__table"
        role="grid"
        aria-label="Performance tracks and rows"
        aria-rowcount={model.tracks.length}
        aria-colcount={8}
        data-testid="track-grid-table"
      >
        {model.tracks.map((track) => (
          <TrackGridRow
            key={track.id}
            track={track}
            {...(onSelectTrack !== undefined ? { onSelectTrack } : {})}
            {...(onSetTrackVolume !== undefined ? { onSetTrackVolume } : {})}
            {...(onRenameTrack !== undefined ? { onRenameTrack } : {})}
            {...(onPanChange !== undefined ? { onPanChange } : {})}
            {...(onMuteChange !== undefined ? { onMuteChange } : {})}
            {...(onSoloChange !== undefined ? { onSoloChange } : {})}
            {...(onDropEffect !== undefined ? { onDropEffect } : {})}
          />
        ))}
      </div>
    </div>
  );
}
