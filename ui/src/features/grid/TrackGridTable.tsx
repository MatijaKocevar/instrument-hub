import type { ReactElement } from "react";

import type { GridModel } from "./model";
import { TrackGridRow } from "./TrackGridRow";
import "./trackGrid.css";

export interface TrackGridActions {
  readonly onSelectTrack?: (index: number) => void;
  readonly onToggleTrackFx?: (index: number, hot: number) => void;
  readonly onSetTrackVolume?: (index: number, gain: number) => void;
  readonly onRenameTrack?: (index: number, name: string) => void;
  readonly onPanChange?: (slot: number, pan: number) => void;
  readonly onMuteChange?: (slot: number, muted: boolean) => void;
  readonly onSoloChange?: (slot: number, solo: boolean) => void;
}

export interface TrackGridTableProps extends TrackGridActions {
  readonly model: GridModel;
}

export function TrackGridTable({
  model,
  onSelectTrack,
  onToggleTrackFx,
  onSetTrackVolume,
  onRenameTrack,
  onPanChange,
  onMuteChange,
  onSoloChange,
}: TrackGridTableProps): ReactElement {
  return (
    <div className="grid__scroll">
      <div
        className="track-grid__table"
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
            {...(onToggleTrackFx !== undefined ? { onToggleTrackFx } : {})}
            {...(onSetTrackVolume !== undefined ? { onSetTrackVolume } : {})}
            {...(onRenameTrack !== undefined ? { onRenameTrack } : {})}
            {...(onPanChange !== undefined ? { onPanChange } : {})}
            {...(onMuteChange !== undefined ? { onMuteChange } : {})}
            {...(onSoloChange !== undefined ? { onSoloChange } : {})}
          />
        ))}
      </div>
    </div>
  );
}
