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
  readonly onDropEffect?: (
    trackIndex: number,
    payload: EffectDragPayload,
  ) => void;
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
    <div className="flex-[1_1_0] min-w-[0] min-h-[0] h-[100%] overflow-x-auto overflow-y-hidden pb-[1px] [overscroll-behavior-x:contain] [scrollbar-width:thin] [-webkit-overflow-scrolling:touch] max-[900px]:[scroll-snap-type:x_proximity] grid__scroll">
      <div
        className="grid grid-cols-[repeat(8,_minmax(0,_1fr))] gap-[2px] min-w-[0] h-[100%] max-[900px]:grid-cols-[repeat(8,_minmax(7rem,_7rem))] max-[900px]:min-w-[max-content] track-grid__table"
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
