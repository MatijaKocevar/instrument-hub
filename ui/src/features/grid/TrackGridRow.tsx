import type { ReactElement } from "react";

import type { GridTrack } from "./trackModel";
import { TRACK_GRID_ROWS } from "./trackModel";
import type { TrackGridActions } from "./TrackGridTable";
import { TrackChannelControls } from "./TrackChannelControls";
import { TrackFxToggle } from "./TrackFxToggle";
import { TrackSelectCell } from "./TrackSelectCell";
import { TrackVolumeFader } from "./TrackVolumeFader";

export interface TrackGridRowProps extends TrackGridActions {
  readonly track: GridTrack;
}

export function TrackGridRow({
  track,
  onSelectTrack,
  onToggleTrackFx,
  onSetTrackVolume,
  onRenameTrack,
  onPanChange,
  onMuteChange,
  onSoloChange,
}: TrackGridRowProps): ReactElement {
  return (
    <section
      className={`track-grid__column${track.selected ? " track-grid__column--selected" : ""}`}
      role="row"
      data-testid="track-column"
      data-track-index={track.index}
      data-track-id={track.id}
      data-selected={track.selected ? "true" : "false"}
      data-status={track.status}
    >
      <TrackSelectCell
        track={track}
        onSelectTrack={onSelectTrack}
        onRenameTrack={onRenameTrack}
      />

      {TRACK_GRID_ROWS.filter((row) => row.role === "fx").map((row) => (
        <TrackFxToggle
          key={`fx-${String(row.hot ?? 0)}`}
          track={track}
          hot={row.hot ?? 0}
          onToggleTrackFx={onToggleTrackFx}
        />
      ))}

      <TrackChannelControls
        track={track}
        {...(onPanChange !== undefined ? { onPanChange } : {})}
        {...(onMuteChange !== undefined ? { onMuteChange } : {})}
        {...(onSoloChange !== undefined ? { onSoloChange } : {})}
      />

      <TrackVolumeFader track={track} onSetTrackVolume={onSetTrackVolume} />
    </section>
  );
}
