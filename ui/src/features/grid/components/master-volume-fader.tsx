import type { ReactElement } from "react";

import { TrackLevelMeter } from "./track-level-meter";
import { VolumeFader } from "./volume-fader";

interface MasterVolumeFaderProps {
  readonly gain: number;
  readonly onSetGain: ((gain: number) => void) | undefined;
}

export function MasterVolumeFader({
  gain,
  onSetGain,
}: MasterVolumeFaderProps): ReactElement {
  return (
    <VolumeFader
      gain={gain}
      inactive={false}
      label="Master volume"
      testIdPrefix="master"
      onChange={onSetGain}
      meter={<TrackLevelMeter slot={-1} index={0} active source="master" />}
    />
  );
}
