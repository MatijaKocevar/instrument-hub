import { useMemo } from "react";
import type { CSSProperties, ReactElement } from "react";

import type { TimeSignature } from "../../../utils/timeline-model";
import {
  MIDI_ROLL_PITCHES,
  MIDI_ROLL_ROW_HEIGHT,
  isBlackKey,
  pitchToY,
} from "../utils/midi-roll-geometry";
import { gridLineMetricsFor } from "../utils/midi-roll-ruler";
import { isPitchInScale, type ScaleModeId } from "../utils/midi-roll-scale";

interface PianoRollRowsProps {
  readonly clipStartTick: number;
  readonly ppq: number;
  readonly pixelsPerQuarter: number;
  readonly timeSignature: TimeSignature;
  readonly snapEnabled: boolean;
  readonly snapTicks: number;
  readonly scaleEnabled: boolean;
  readonly scaleRoot: number;
  readonly scaleMode: ScaleModeId;
}

export function PianoRollRows({
  clipStartTick,
  ppq,
  pixelsPerQuarter,
  timeSignature,
  snapEnabled,
  snapTicks,
  scaleEnabled,
  scaleRoot,
  scaleMode,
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
        const inScale = isPitchInScale(pitch, scaleRoot, scaleMode);
        const background = !scaleEnabled
          ? black
            ? "[background:rgb(0_0_0_/_32%)]"
            : "[background:rgb(255_255_255_/_1.5%)]"
          : inScale
            ? black
              ? "[background:rgb(0_0_0_/_22%)]"
              : "[background:rgb(255_255_255_/_4%)]"
            : black
              ? "[background:rgb(0_0_0_/_55%)]"
              : "[background:rgb(0_0_0_/_26%)]";

        return (
          <div
            key={pitch}
            className={`absolute right-[0] left-[0] z-[0] [border-bottom:1px_solid_rgb(0_0_0_/_22%)] ${background} pointer-events-none midi-piano-roll__row${black ? " midi-piano-roll__row--black" : ""}${isC ? " [border-top:1px_solid_rgb(255_255_255_/_8%)] midi-piano-roll__row--c" : ""}`}
            data-pitch={pitch}
            data-in-scale={scaleEnabled ? (inScale ? "true" : "false") : ""}
            style={{ top: pitchToY(pitch), height: MIDI_ROLL_ROW_HEIGHT }}
            aria-hidden="true"
          />
        );
      })}
      <div
        className="absolute inset-[0] z-[1] pointer-events-none midi-piano-roll__grid-lines"
        data-testid="piano-roll-grid-lines"
        data-bar-px={lines.barPx}
        data-beat-px={lines.beatPx}
        style={lineStyle}
        aria-hidden="true"
      />
    </>
  );
}
