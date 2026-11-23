import type { ReactElement } from "react";

import type { GridTrack } from "./trackModel";
import { TrackLevelMeter } from "./TrackLevelMeter";
import { VolumeFader } from "./VolumeFader";

interface TrackVolumeFaderProps {
  readonly track: GridTrack;
  readonly onSetTrackVolume:
    ((index: number, gain: number) => void) | undefined;
}

export function TrackVolumeFader({
  track,
  onSetTrackVolume,
}: TrackVolumeFaderProps): ReactElement {
  const inactive = !track.hasInstrument;

  return (
    <VolumeFader
      gain={track.gain}
      inactive={inactive}
      label={`Track ${String(track.index + 1)} volume`}
      testIdPrefix="track"
      index={track.index}
      onChange={
        onSetTrackVolume === undefined
          ? undefined
          : (next) => {
              onSetTrackVolume(track.index, next);
            }
      }
      meter={
        <TrackLevelMeter
          slot={track.slot}
          index={track.index}
          active={!inactive}
        />
      }
    />
  );
}
