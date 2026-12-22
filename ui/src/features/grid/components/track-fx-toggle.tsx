import type { ReactElement } from "react";

import { FxToggleCell } from "./fx-toggle-cell";
import type { GridTrack } from "../utils/track-model";

interface TrackFxToggleProps {
  readonly track: GridTrack;
  readonly hot: number;
  readonly onToggleTrackFx: ((index: number, hot: number) => void) | undefined;
}

export function TrackFxToggle({
  track,
  hot,
  onToggleTrackFx,
}: TrackFxToggleProps): ReactElement {
  const inactive = !track.hasInstrument;
  const entry = track.hotFx[hot];
  const assigned = !inactive && entry !== undefined && entry.id.length > 0;

  return (
    <FxToggleCell
      hot={hot}
      trackIndex={track.index}
      name={entry?.name || entry?.id || ""}
      assigned={assigned}
      bypassed={entry?.bypassed === true}
      inactive={inactive}
      disabled={inactive || !assigned || onToggleTrackFx === undefined}
      label={`Track ${String(track.index + 1)} hot FX ${String(hot + 1)}`}
      inactiveLabel="No instrument"
      inactiveHint="Assign an instrument"
      unassignedHint="Assign in Instrument"
      testIdPrefix="track"
      onPress={
        onToggleTrackFx === undefined
          ? undefined
          : () => {
              onToggleTrackFx(track.index, hot);
            }
      }
    />
  );
}
