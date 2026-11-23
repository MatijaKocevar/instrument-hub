import type { ReactElement } from "react";

import { TrackLevelMeter } from "./TrackLevelMeter";
import { VolumeFader } from "./VolumeFader";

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
