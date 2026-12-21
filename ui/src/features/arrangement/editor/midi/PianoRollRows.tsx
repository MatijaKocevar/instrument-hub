import { useMemo } from "react";
import type { CSSProperties, ReactElement } from "react";

import type { TimeSignature } from "../../timelineModel";
import {
  MIDI_ROLL_PITCHES,
  MIDI_ROLL_ROW_HEIGHT,
  isBlackKey,
  pitchToY,
} from "./midiRollGeometry";
import { gridLineMetricsFor } from "./midiRollRuler";

interface PianoRollRowsProps {
  readonly clipStartTick: number;
  readonly ppq: number;
  readonly pixelsPerQuarter: number;
  readonly timeSignature: TimeSignature;
  readonly snapEnabled: boolean;
  readonly snapTicks: number;
}

export function PianoRollRows({
  clipStartTick,
  ppq,
  pixelsPerQuarter,
  timeSignature,
  snapEnabled,
  snapTicks,
}: PianoRollRowsProps): ReactElement {
  const lines = useMemo(
    () =>
      gridLineMetricsFor(
        clipStartTick,
        ppq,
        pixelsPerQuarter,
        timeSignature,
        snapEnabled,
        snapTicks,
      ),
    [
      clipStartTick,
      pixelsPerQuarter,
      ppq,
      snapEnabled,
      snapTicks,
      timeSignature,
    ],
  );
  const lineStyle = {
    backgroundImage: [
      "linear-gradient(to right, rgba(255,255,255,0.26) 1px, transparent 1px)",
      "linear-gradient(to right, rgba(255,255,255,0.12) 1px, transparent 1px)",
      ...(lines.showGrid
        ? [
            "linear-gradient(to right, rgba(255,255,255,0.055) 1px, transparent 1px)",
          ]
        : []),
    ].join(","),
    backgroundSize: `${String(lines.barPx)}px 100%, ${String(lines.beatPx)}px 100%${lines.showGrid ? `, ${String(lines.gridPx)}px 100%` : ""}`,
    backgroundPosition: `${String(lines.barOffsetPx)}px 0, ${String(lines.beatOffsetPx)}px 0${lines.showGrid ? `, ${String(lines.gridOffsetPx)}px 0` : ""}`,
  } as CSSProperties;

  return (
    <>
      {MIDI_ROLL_PITCHES.map((pitch) => {
        const black = isBlackKey(pitch);
        const isC = pitch % 12 === 0;

        return (
          <div
            key={pitch}
            className={`midi-piano-roll__row${black ? " midi-piano-roll__row--black" : ""}${isC ? " midi-piano-roll__row--c" : ""}`}
            data-pitch={pitch}
            style={{ top: pitchToY(pitch), height: MIDI_ROLL_ROW_HEIGHT }}
            aria-hidden="true"
          />
        );
      })}
      <div
        className="midi-piano-roll__grid-lines"
        data-testid="piano-roll-grid-lines"
        data-bar-px={lines.barPx}
        data-beat-px={lines.beatPx}
        style={lineStyle}
        aria-hidden="true"
      />
    </>
  );
}
