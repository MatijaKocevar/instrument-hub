import { useState } from "react";
import type { Dispatch, SetStateAction } from "react";

import { quantizeOptionsFor } from "../utils/midi-roll-geometry";

export interface MidiRollQuantizeState {
  readonly quantizeGrid: number;
  readonly setQuantizeGrid: Dispatch<SetStateAction<number>>;
  readonly quantizeDurations: boolean;
  readonly setQuantizeDurations: Dispatch<SetStateAction<boolean>>;
}

export function useMidiRollQuantizeState(
  ppq: number,
  snapTicks: number,
): MidiRollQuantizeState {
  const [quantizeGrid, setQuantizeGrid] = useState(() => {
    const options = quantizeOptionsFor(ppq);
    const matched = options.find((option) => option.ticks === snapTicks);

    return matched?.ticks ?? Math.max(1, Math.round(ppq / 4));
  });
  const [quantizeDurations, setQuantizeDurations] = useState(false);

  return {
    quantizeGrid,
    setQuantizeGrid,
    quantizeDurations,
    setQuantizeDurations,
  };
}
