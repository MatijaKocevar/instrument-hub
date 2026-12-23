import { useEffect, useRef } from "react";
import type { CSSProperties, ReactElement } from "react";

import { subscribeFrame } from "../../../state/runtime/frame-loop";
import {
  approachMeterPercent,
  meterLevelForPeak,
  useMeterStore,
} from "../../grid";

const ATTACK_MS = 8;
const RELEASE_MS = 18;

export function ArrangementTrackMeter({
  slot,
}: {
  readonly slot: number;
}): ReactElement {
  const store = useMeterStore();
  const fillRef = useRef<HTMLSpanElement | null>(null);
  const coverRef = useRef<HTMLSpanElement | null>(null);
  const displayPercentRef = useRef(0);
  const lastTransformRef = useRef("");

  useEffect(() => {
    const applyFrame = (_now: number, deltaMs: number): void => {
      const snapshot = store.getSnapshot();
      const live = snapshot.connected;
      const peak = live ? (snapshot.slots[slot]?.peak ?? 0) : 0;
      const targetPercent = live ? meterLevelForPeak(peak).percent : 0;
      const percent = approachMeterPercent(
        displayPercentRef.current,
        targetPercent,
        deltaMs,
        ATTACK_MS,
        RELEASE_MS,
      );

      displayPercentRef.current = percent;

      const element = fillRef.current;
      const cover = coverRef.current;

      if (element !== null) {
        const connected = live ? "true" : "false";
        const percentText = percent.toFixed(1);

        if (element.dataset.connected !== connected)
          element.dataset.connected = connected;
        if (element.dataset.percent !== percentText)
          element.dataset.percent = percentText;
      }

      if (cover !== null) {
        const transform = `scaleX(${(1 - percent / 100).toFixed(4)})`;

        if (lastTransformRef.current !== transform) {
          lastTransformRef.current = transform;
          cover.style.transform = transform;
        }
      }
    };

    const unsubscribeFrame = subscribeFrame(applyFrame);

    return () => {
      unsubscribeFrame();
    };
  }, [slot, store]);

  const snapshot = store.getSnapshot();
  const peak = snapshot.connected ? (snapshot.slots[slot]?.peak ?? 0) : 0;
  const level = meterLevelForPeak(peak);
  const coverStyle = {
    transform: `scaleX(${(1 - level.percent / 100).toFixed(4)})`,
  } satisfies CSSProperties;

  return (
    <div
      className="relative h-[2px] w-[100%] overflow-hidden [background:var(--ab-deep)] arrangement-track-mix__meter"
      aria-hidden="true"
      data-help-body="Live output level for this track."
    >
      <span
        ref={fillRef}
        className="block w-[100%] h-[100%] bg-[#7bd36a] arrangement-track-mix__meter-fill"
        data-testid="arrangement-track-meter"
        data-connected={snapshot.connected ? "true" : "false"}
        data-percent={level.percent.toFixed(1)}
      />
      <span
        ref={coverRef}
        className="absolute inset-[0] [background:var(--ab-deep)] [transform-origin:right] [will-change:transform] pointer-events-none arrangement-track-mix__meter-cover"
        style={coverStyle}
        aria-hidden="true"
      />
    </div>
  );
}
