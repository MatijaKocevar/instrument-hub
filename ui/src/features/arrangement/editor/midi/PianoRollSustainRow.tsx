import type { ReactElement } from "react";

import type { ControlArrangementSustainEvent } from "../../../../api/client";
import { tickToX } from "./midiRollGeometry";

interface PianoRollSustainRowProps {
  readonly events: readonly ControlArrangementSustainEvent[];
  readonly loopEnabled: boolean;
  readonly loopLength: number;
  readonly ppq: number;
  readonly pixelsPerQuarter: number;
  readonly contentWidth: number;
}

export function PianoRollSustainRow({
  events,
  loopEnabled,
  loopLength,
  ppq,
  pixelsPerQuarter,
  contentWidth,
}: PianoRollSustainRowProps): ReactElement {
  return (
    <div
      className="midi-piano-roll__sustain-row"
      data-testid="piano-roll-sustain-row"
      data-count={events.length}
      data-loop-length-ticks={loopLength}
      style={{ width: contentWidth }}
    >
      {events.length === 0 ? (
        <span
          className="midi-piano-roll__sustain-empty"
          data-testid="piano-roll-sustain-empty"
        >
          No sustain (CC64) events
        </span>
      ) : null}
      {events.map((event, index) => {
        const outsideLoop =
          loopEnabled && event.tick >= loopLength ? true : false;
        const height = Math.max(4, (event.value / 127) * 18);
        const classes = [
          "midi-piano-roll__sustain-marker",
          outsideLoop ? "midi-piano-roll__sustain-marker--outside" : "",
        ]
          .filter((entry) => entry.length > 0)
          .join(" ");

        return (
          <span
            key={`${String(event.tick)}-${String(index)}`}
            className={classes}
            style={{
              left: tickToX(event.tick, ppq, pixelsPerQuarter),
              height,
            }}
            data-testid="piano-roll-sustain-marker"
            data-tick={event.tick}
            data-value={event.value}
            data-outside-loop={outsideLoop ? "true" : "false"}
            title={`Sustain CC64 value ${String(event.value)} at tick ${String(event.tick)} (preserved)`}
          />
        );
      })}
    </div>
  );
}
