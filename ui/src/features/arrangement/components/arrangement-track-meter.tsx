import { useContext } from "react";
import type { CSSProperties, ReactElement } from "react";

import { meterLevelForPeak, TrackMetersContext } from "../../grid";

export function ArrangementTrackMeter({
  slot,
}: {
  readonly slot: number;
}): ReactElement {
  const meters = useContext(TrackMetersContext);
  const peak = meters.connected ? (meters.slots[slot]?.peak ?? 0) : 0;
  const level = meterLevelForPeak(peak);
  const fillStyle = {
    width: `${level.percent.toFixed(1)}%`,
  } satisfies CSSProperties;

  return (
    <div
      className="relative h-[3px] w-[100%] overflow-hidden rounded-[999px] [background:var(--ih-inset)] shadow-[inset_0_0_0_1px_var(--ih-border)] arrangement-track-mix__meter"
      aria-hidden="true"
    >
      <span
        className="block h-[100%] rounded-[inherit] [background:linear-gradient(90deg,_#4f9e4f_0%,_#79bc79_72%,_#d6a63c_86%,_#d67f3c_96%,_#d96161_100%)] arrangement-track-mix__meter-fill"
        data-testid="arrangement-track-meter"
        data-connected={meters.connected ? "true" : "false"}
        data-percent={level.percent.toFixed(1)}
        style={fillStyle}
      />
    </div>
  );
}
