import { useCallback, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";

import type { ControlArrangementMidiNote } from "../../../../../api/client";
import { snapTickToGrid } from "../../../utils/snap";
import { createNote, nextNoteId } from "../utils/midi-roll-edits";
import {
  defaultNoteLength,
  xToTick,
  yToPitch,
} from "../utils/midi-roll-geometry";
import {
  gridContentRect,
  type MidiRollDragOptions,
} from "../utils/midi-roll-drag-options";
import { usePointerDragListeners } from "./use-pointer-drag-listeners";

interface AddSession {
  readonly base: readonly ControlArrangementMidiNote[];
  readonly id: string;
  readonly pitch: number;
  readonly startTick: number;
  readonly startX: number;
  readonly ppq: number;
  readonly pixelsPerQuarter: number;
  readonly snapEnabled: boolean;
  readonly snapTicks: number;
  readonly lengthTicks: number;
  readonly defaultLength: number;
  readonly previousSelection: readonly string[];
  started: boolean;
  draft: ControlArrangementMidiNote;
}

export interface AddNoteDragController {
  readonly active: boolean;
  readonly addDraft: ControlArrangementMidiNote | null;
  readonly beginGridPointerDown: (
    event: ReactPointerEvent<HTMLElement>,
  ) => void;
  readonly cancel: () => boolean;
}

export function useAddNoteDrag(
  options: MidiRollDragOptions,
): AddNoteDragController {
  const latest = useRef(options);
  const sessionRef = useRef<AddSession | null>(null);
  const [active, setActive] = useState(false);
  const [addDraft, setAddDraft] = useState<ControlArrangementMidiNote | null>(
    null,
  );

  latest.current = options;

  const clear = useCallback((): void => {
    sessionRef.current = null;
    setActive(false);
    setAddDraft(null);
  }, []);

  const cancel = useCallback((): boolean => {
    const session = sessionRef.current;

    if (session === null) return false;

    clear();
    latest.current.setSelectedIds(session.previousSelection);
    return true;
  }, [clear]);

  const beginGridPointerDown = useCallback(
    (event: ReactPointerEvent<HTMLElement>): void => {
      if (event.button !== 0) return;

      event.preventDefault();
      event.stopPropagation();
      const current = latest.current;

      if (!current.guardEdit()) return;

      const rect = gridContentRect(event.currentTarget);

      if (rect === null) return;

      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const rawTick = xToTick(x, current.ppq, current.pixelsPerQuarter);
      const snapped = current.snapEnabled
        ? snapTickToGrid(rawTick, current.snapTicks, true)
        : Math.round(rawTick);
      const length = Math.max(1, current.clip.lengthTicks);
      const defaultLen = defaultNoteLength(
        current.snapEnabled,
        current.snapTicks,
        current.ppq,
      );
      let startTick = Math.max(0, snapped);

      if (current.snapEnabled && current.snapTicks > 0) {
        if (startTick >= length)
          startTick =
            Math.floor((length - 1) / current.snapTicks) * current.snapTicks;
      } else {
        startTick = Math.min(startTick, length - 1);
      }

      const pitch = yToPitch(y);
      const id = nextNoteId();
      const initial = createNote(
        {
          id,
          startTick,
          durationTicks: defaultLen,
          pitch,
          velocity: 100,
          channel: 1,
        },
        length,
      );
      const previousSelection = current.selectedIds;

      current.setSelectedIds([]);
      sessionRef.current = {
        base: current.notes,
        id,
        pitch,
        startTick,
        startX: event.clientX,
        ppq: current.ppq,
        pixelsPerQuarter: current.pixelsPerQuarter,
        snapEnabled: current.snapEnabled,
        snapTicks: current.snapTicks,
        lengthTicks: length,
        defaultLength: defaultLen,
        previousSelection,
        started: false,
        draft: initial,
      };
      setActive(true);
      setAddDraft(initial);
    },
    [],
  );

  usePointerDragListeners({
    onMove: (event) => {
      const session = sessionRef.current;

      if (session === null) return;

      const dx = event.clientX - session.startX;

      if (!session.started) {
        if (Math.abs(dx) < 2) return;

        session.started = true;
      }

      if (session.pixelsPerQuarter <= 0) return;

      const maxDuration = Math.max(1, session.lengthTicks - session.startTick);
      const rawDuration = Math.max(
        0,
        (dx / session.pixelsPerQuarter) * session.ppq,
      );
      let duration = session.defaultLength;

      if (session.snapEnabled && session.snapTicks > 0) {
        const snapped =
          Math.max(1, Math.round(rawDuration / session.snapTicks)) *
          session.snapTicks;

        duration = Math.max(session.snapTicks, snapped);
      } else {
        duration = Math.max(1, Math.round(rawDuration));
      }

      duration = Math.min(maxDuration, Math.max(1, duration));
      session.draft = createNote(
        {
          id: session.id,
          startTick: session.startTick,
          durationTicks: duration,
          pitch: session.pitch,
          velocity: 100,
          channel: 1,
        },
        session.lengthTicks,
      );
      setAddDraft(session.draft);
    },
    onUp: () => {
      const session = sessionRef.current;

      if (session === null) return;

      clear();
      const current = latest.current;

      current.setSelectedIds([session.id]);
      void current.commitNotes([...session.base, session.draft]).then((ok) => {
        if (!ok) current.setSelectedIds(session.previousSelection);
      });
    },
    onCancel: cancel,
    onEscape: cancel,
  });

  return { active, addDraft, beginGridPointerDown, cancel };
}
