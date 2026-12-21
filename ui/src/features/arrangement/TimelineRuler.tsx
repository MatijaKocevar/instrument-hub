import { useMemo } from "react";
import type { ReactElement } from "react";

import { rulerTicksFor } from "./rulerModel";
import type { TimeSignature, VisibleTickRange } from "./timelineModel";

interface TimelineRulerProps {
  readonly visibleRange: VisibleTickRange;
  readonly ppq: number;
  readonly pixelsPerQuarter: number;
  readonly timeSignature: TimeSignature;
}

export function TimelineRuler({
  visibleRange,
  ppq,
  pixelsPerQuarter,
  timeSignature,
}: TimelineRulerProps): ReactElement {
  const ticks = useMemo(
    () => rulerTicksFor(visibleRange, ppq, pixelsPerQuarter, timeSignature),
    [pixelsPerQuarter, ppq, timeSignature, visibleRange],
  );

  return (
    <div className="arrangement-ruler" data-testid="arrangement-ruler">
      {ticks.map((tick) =>
        tick.kind === "bar" ? (
          <div
            key={`bar-${String(tick.tick)}`}
            className="arrangement-ruler__tick arrangement-ruler__tick--bar"
            data-kind="bar"
            data-tick={tick.tick}
            style={{ left: tick.leftPx }}
          >
            <span className="arrangement-ruler__label">{tick.label}</span>
          </div>
        ) : (
          <div
            key={`beat-${String(tick.tick)}`}
            className="arrangement-ruler__tick arrangement-ruler__tick--beat"
            data-kind="beat"
            data-tick={tick.tick}
            style={{ left: tick.leftPx }}
          />
        ),
      )}
    </div>
  );
}
