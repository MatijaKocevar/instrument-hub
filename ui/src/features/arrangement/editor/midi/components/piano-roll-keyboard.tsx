import { utilityClasses } from "../../../../../class-variants";
import type { ReactElement } from "react";

import {
  MIDI_ROLL_GRID_HEIGHT,
  MIDI_ROLL_PITCH_COUNT,
  MIDI_ROLL_PITCH_MAX,
  MIDI_ROLL_ROW_HEIGHT,
  isBlackKey,
  noteName,
  pitchToY,
} from "../utils/midi-roll-geometry";

const PITCHES = Array.from(
  { length: MIDI_ROLL_PITCH_COUNT },
  (_, index) => MIDI_ROLL_PITCH_MAX - index,
);

export function PianoRollKeyboard(): ReactElement {
  return (
    <div
      className="relative w-[100%] midi-piano-roll__keyboard"
      data-testid="piano-roll-keyboard"
      data-pitch-min="0"
      data-pitch-max="127"
      style={{ height: MIDI_ROLL_GRID_HEIGHT }}
      aria-hidden="true"
    >
      {PITCHES.map((pitch) => {
        const black = isBlackKey(pitch);
        const isC = pitch % 12 === 0;
        const classes = [
          "midi-piano-roll__key",
          black ? "midi-piano-roll__key--black" : "midi-piano-roll__key--white",
          isC ? "midi-piano-roll__key--c" : "",
        ]
          .filter((entry) => entry.length > 0)
          .join(" ");

        return (
          <div
            key={pitch}
            className={utilityClasses(classes)}
            data-pitch={pitch}
            data-note={noteName(pitch)}
            data-black={black ? "true" : "false"}
            style={{ top: pitchToY(pitch), height: MIDI_ROLL_ROW_HEIGHT }}
            title={noteName(pitch)}
          >
            <span>{noteName(pitch)}</span>
          </div>
        );
      })}
    </div>
  );
}
