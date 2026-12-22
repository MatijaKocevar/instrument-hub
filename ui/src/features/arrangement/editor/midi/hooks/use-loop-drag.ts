import { useCallback, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";

import { snapTickToGrid } from "../../../utils/snap";
import { loopLengthOf } from "../utils/midi-roll-geometry";
import type { MidiRollDragOptions } from "../utils/midi-roll-drag-options";
import { usePointerDragListeners } from "./use-pointer-drag-listeners";

interface LoopSession {
  readonly originLoop: number;
  readonly startX: number;
  readonly ppq: number;
  readonly pixelsPerQuarter: number;
  readonly snapEnabled: boolean;
  readonly snapTicks: number;
  readonly lengthTicks: number;
  draft: number | null;
}

export interface LoopDragController {
  readonly active: boolean;
  readonly loopDraft: number | null;
  readonly beginLoopPointerDown: (
    event: ReactPointerEvent<HTMLElement>,
  ) => void;
  readonly cancel: () => boolean;
}

export function useLoopDrag(options: MidiRollDragOptions): LoopDragController {
  const latest = useRef(options);
  const sessionRef = useRef<LoopSession | null>(null);
  const [active, setActive] = useState(false);
  const [loopDraft, setLoopDraft] = useState<number | null>(null);

  latest.current = options;

  const clear = useCallback((): void => {
    sessionRef.current = null;
    setActive(false);
    setLoopDraft(null);
  }, []);

  const cancel = useCallback((): boolean => {
    if (sessionRef.current === null) return false;

    clear();
    return true;
  }, [clear]);

  const beginLoopPointerDown = useCallback(
    (event: ReactPointerEvent<HTMLElement>): void => {
      if (event.button !== 0) return;

      event.preventDefault();
      event.stopPropagation();
      const current = latest.current;

      if (!current.guardEdit()) return;

      sessionRef.current = {
        originLoop: loopLengthOf(current.clip) ?? current.clip.lengthTicks,
        startX: event.clientX,
        ppq: current.ppq,
        pixelsPerQuarter: current.pixelsPerQuarter,
        snapEnabled: current.snapEnabled,
        snapTicks: current.snapTicks,
        lengthTicks: current.clip.lengthTicks,
        draft: null,
      };
      setActive(true);
    },
    [],
  );

  usePointerDragListeners({
    onMove: (event) => {
      const session = sessionRef.current;

      if (session === null) return;

      const dx = event.clientX - session.startX;

      if (session.draft === null && Math.abs(dx) < 2) return;
      if (session.pixelsPerQuarter <= 0) return;

      const raw =
        session.originLoop + (dx / session.pixelsPerQuarter) * session.ppq;
      const snapped = session.snapEnabled
        ? snapTickToGrid(raw, session.snapTicks, true)
        : Math.round(raw);
      const next = Math.min(session.lengthTicks, Math.max(1, snapped));

      session.draft = next;
      setLoopDraft(next);
    },
    onUp: () => {
      const session = sessionRef.current;

      if (session === null) return;

      clear();

      if (session.draft !== null && session.draft !== session.originLoop)
        void latest.current.onSetLoopLength(session.draft);
    },
    onCancel: cancel,
    onEscape: cancel,
  });

  return { active, loopDraft, beginLoopPointerDown, cancel };
}
