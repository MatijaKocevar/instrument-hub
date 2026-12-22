import { useCallback, useState } from "react";

import type { ArrangementClipPatch } from "../../../../../api/arrangement";
import type { ControlArrangementMidiClip } from "../../../../../api/client";
import { loopLengthOf } from "../utils/midi-roll-geometry";
import type { MidiRollNoteState } from "./use-midi-roll-note-state";

export interface MidiRollQuantizeLoop {
  readonly quantizeBusy: boolean;
  readonly applyQuantize: (
    gridTicks: number,
    quantizeDurations: boolean,
  ) => Promise<boolean>;
  readonly setLoopLength: (loopLengthTicks: number | null) => Promise<boolean>;
}

interface Options {
  readonly clip: ControlArrangementMidiClip;
  readonly state: MidiRollNoteState;
  readonly onQuantizeNotes: (
    clipId: string,
    gridTicks: number,
    quantizeDurations: boolean,
  ) => Promise<boolean>;
  readonly onUpdateClip: (
    clipId: string,
    patch: ArrangementClipPatch,
  ) => Promise<boolean>;
}

export function useMidiRollQuantizeLoop({
  clip,
  state,
  onQuantizeNotes,
  onUpdateClip,
}: Options): MidiRollQuantizeLoop {
  const { guardEdit, notesRef, setError } = state;
  const [quantizeBusy, setQuantizeBusy] = useState(false);

  const applyQuantize = useCallback(
    async (gridTicks: number, quantizeDurations: boolean): Promise<boolean> => {
      if (!guardEdit()) return false;

      if (notesRef.current.length === 0) {
        setError("No notes to quantize");
        return false;
      }

      setQuantizeBusy(true);
      setError(null);

      const ok = await onQuantizeNotes(clip.id, gridTicks, quantizeDurations);

      if (!ok) setError("Could not quantize notes — the clip was not changed.");

      setQuantizeBusy(false);
      return ok;
    },
    [clip.id, guardEdit, notesRef, onQuantizeNotes, setError],
  );

  const setLoopLength = useCallback(
    async (loopLengthTicks: number | null): Promise<boolean> => {
      if (!guardEdit()) return false;

      const currentLoop = loopLengthOf(clip);

      if (
        (loopLengthTicks === null && currentLoop === undefined) ||
        (loopLengthTicks !== null && currentLoop === loopLengthTicks)
      )
        return true;

      setError(null);
      const ok = await onUpdateClip(clip.id, { loopLengthTicks });

      if (!ok) setError("Could not update the loop length.");

      return ok;
    },
    [clip, guardEdit, onUpdateClip, setError],
  );

  return { quantizeBusy, applyQuantize, setLoopLength };
}
