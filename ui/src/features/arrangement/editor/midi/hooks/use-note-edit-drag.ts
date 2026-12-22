import { useCallback, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";

import type { ControlArrangementMidiNote } from "../../../../../api/client";
import { notesEqual } from "../utils/midi-roll-edits";
import { resizeNote, setNoteVelocity } from "../utils/midi-roll-transforms";
import { velocityFromPointer } from "../utils/midi-roll-geometry";
import type { MidiRollDragOptions } from "../utils/midi-roll-drag-options";
import { usePointerDragListeners } from "./use-pointer-drag-listeners";

interface ResizeSession {
  readonly kind: "resize";
  readonly base: readonly ControlArrangementMidiNote[];
  readonly noteId: string;
  readonly startX: number;
  readonly originEndTick: number;
  readonly ppq: number;
  readonly pixelsPerQuarter: number;
  readonly snapEnabled: boolean;
  readonly snapTicks: number;
  readonly lengthTicks: number;
  draft: readonly ControlArrangementMidiNote[] | null;
}

interface VelocitySession {
  readonly kind: "velocity";
  readonly base: readonly ControlArrangementMidiNote[];
  readonly affectedIds: readonly string[];
  readonly laneTop: number;
  readonly laneHeight: number;
  lastVelocity: number;
  draft: readonly ControlArrangementMidiNote[] | null;
}

type EditSession = ResizeSession | VelocitySession;

export interface NoteEditDragController {
  readonly mode: "resize" | "velocity" | null;
  readonly draftNotes: readonly ControlArrangementMidiNote[] | null;
  readonly beginResizePointerDown: (
    event: ReactPointerEvent<HTMLElement>,
    note: ControlArrangementMidiNote,
  ) => void;
  readonly beginVelocityPointerDown: (
    event: ReactPointerEvent<HTMLElement>,
    note: ControlArrangementMidiNote,
  ) => void;
  readonly cancel: () => boolean;
}

function velocityRect(target: EventTarget | null): DOMRect | null {
  if (!(target instanceof Element)) return null;

  const content = target.closest('[data-testid="piano-roll-velocity-content"]');

  return content instanceof HTMLElement
    ? content.getBoundingClientRect()
    : null;
}

export function useNoteEditDrag(
  options: MidiRollDragOptions,
): NoteEditDragController {
  const latest = useRef(options);
  const sessionRef = useRef<EditSession | null>(null);
  const [mode, setMode] = useState<"resize" | "velocity" | null>(null);
  const [draftNotes, setDraftNotes] = useState<
    readonly ControlArrangementMidiNote[] | null
  >(null);

  latest.current = options;

  const clear = useCallback((): void => {
    sessionRef.current = null;
    setMode(null);
    setDraftNotes(null);
  }, []);

  const cancel = useCallback((): boolean => {
    if (sessionRef.current === null) return false;

    clear();
    return true;
  }, [clear]);

  const beginResizePointerDown = useCallback(
    (
      event: ReactPointerEvent<HTMLElement>,
      note: ControlArrangementMidiNote,
    ): void => {
      if (event.button !== 0) return;

      event.preventDefault();
      event.stopPropagation();
      const current = latest.current;

      if (!current.guardEdit()) return;

      if (!current.selectedIds.includes(note.id))
        current.setSelectedIds([note.id]);

      sessionRef.current = {
        kind: "resize",
        base: current.notes,
        noteId: note.id,
        startX: event.clientX,
        originEndTick: note.startTick + note.durationTicks,
        ppq: current.ppq,
        pixelsPerQuarter: current.pixelsPerQuarter,
        snapEnabled: current.snapEnabled,
        snapTicks: current.snapTicks,
        lengthTicks: current.clip.lengthTicks,
        draft: null,
      };
      setMode("resize");
    },
    [],
  );

  const beginVelocityPointerDown = useCallback(
    (
      event: ReactPointerEvent<HTMLElement>,
      note: ControlArrangementMidiNote,
    ): void => {
      if (event.button !== 0) return;

      event.preventDefault();
      event.stopPropagation();
      const current = latest.current;

      if (!current.guardEdit()) return;

      const rect = velocityRect(event.currentTarget);

      if (rect === null) return;

      const affectedIds =
        current.selectedIds.includes(note.id) && current.selectedIds.length > 1
          ? current.selectedIds
          : [note.id];

      sessionRef.current = {
        kind: "velocity",
        base: current.notes,
        affectedIds,
        laneTop: rect.top,
        laneHeight: rect.height,
        lastVelocity: note.velocity,
        draft: null,
      };
      setMode("velocity");
    },
    [],
  );

  usePointerDragListeners({
    onMove: (event) => {
      const session = sessionRef.current;

      if (session === null) return;

      if (session.kind === "resize") {
        const dx = event.clientX - session.startX;

        if (Math.abs(dx) < 1 && session.draft === null) return;
        if (session.pixelsPerQuarter <= 0) return;

        const rawEnd =
          session.originEndTick + (dx / session.pixelsPerQuarter) * session.ppq;
        const next = resizeNote(
          session.base,
          session.noteId,
          rawEnd,
          session.snapEnabled,
          session.snapTicks,
          session.lengthTicks,
        );

        session.draft = notesEqual(next, session.base) ? null : next;
        setDraftNotes(session.draft);
        return;
      }

      const velocity = velocityFromPointer(
        event.clientY,
        session.laneTop,
        session.laneHeight,
      );

      if (velocity === session.lastVelocity) return;

      session.lastVelocity = velocity;
      const next = setNoteVelocity(session.base, session.affectedIds, velocity);

      session.draft = notesEqual(next, session.base) ? null : next;
      setDraftNotes(session.draft);
    },
    onUp: () => {
      const session = sessionRef.current;

      if (session === null) return;

      clear();

      if (session.draft !== null)
        void latest.current.commitNotes(session.draft);
    },
    onCancel: cancel,
    onEscape: cancel,
  });

  return {
    mode,
    draftNotes,
    beginResizePointerDown,
    beginVelocityPointerDown,
    cancel,
  };
}
