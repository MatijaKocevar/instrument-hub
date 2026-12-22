import { useCallback, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";

import type { ControlArrangementMidiNote } from "../../../../../api/client";
import {
  duplicateNotes,
  nextNoteId,
  notesEqual,
} from "../utils/midi-roll-edits";
import { moveNotes } from "../utils/midi-roll-transforms";
import { MIDI_ROLL_ROW_HEIGHT } from "../utils/midi-roll-geometry";
import type { MidiRollDragOptions } from "../utils/midi-roll-drag-options";
import { usePointerDragListeners } from "./use-pointer-drag-listeners";

interface MoveSession {
  readonly base: readonly ControlArrangementMidiNote[];
  readonly selectedIds: readonly string[];
  readonly primaryId: string;
  readonly startX: number;
  readonly startY: number;
  readonly ppq: number;
  readonly pixelsPerQuarter: number;
  readonly snapEnabled: boolean;
  readonly snapTicks: number;
  readonly lengthTicks: number;
  readonly duplicateOriginIds?: readonly string[] | undefined;
  readonly collapseToNoteId?: string | undefined;
  started: boolean;
  draft: readonly ControlArrangementMidiNote[] | null;
}

export interface NoteMoveDragController {
  readonly dragging: boolean;
  readonly draftNotes: readonly ControlArrangementMidiNote[] | null;
  readonly beginNotePointerDown: (
    event: ReactPointerEvent<HTMLElement>,
    note: ControlArrangementMidiNote,
  ) => void;
  readonly cancel: () => boolean;
}

export function useNoteMoveDrag(
  options: MidiRollDragOptions,
): NoteMoveDragController {
  const latest = useRef(options);
  const sessionRef = useRef<MoveSession | null>(null);
  const [dragging, setDragging] = useState(false);
  const [draftNotes, setDraftNotes] = useState<
    readonly ControlArrangementMidiNote[] | null
  >(null);

  latest.current = options;

  const clear = useCallback((): void => {
    sessionRef.current = null;
    setDragging(false);
    setDraftNotes(null);
  }, []);

  const cancel = useCallback((): boolean => {
    const session = sessionRef.current;

    if (session === null) return false;

    clear();

    if (session.duplicateOriginIds !== undefined)
      latest.current.setSelectedIds(session.duplicateOriginIds);

    return true;
  }, [clear]);

  const beginNotePointerDown = useCallback(
    (
      event: ReactPointerEvent<HTMLElement>,
      note: ControlArrangementMidiNote,
    ): void => {
      if (event.button !== 0) return;

      event.preventDefault();
      event.stopPropagation();
      const current = latest.current;

      if (!current.guardEdit()) return;

      if (event.shiftKey || event.ctrlKey || event.metaKey) {
        current.toggleNoteSelection(note.id, true);
        return;
      }

      const baseSelection = current.selectedIds.includes(note.id)
        ? current.selectedIds
        : [note.id];
      let base = current.notes;
      let selectedIds = baseSelection;
      let primaryId = note.id;
      let duplicateOriginIds: readonly string[] | undefined;
      let collapseToNoteId: string | undefined;

      if (
        !event.altKey &&
        current.selectedIds.length > 1 &&
        current.selectedIds.includes(note.id)
      )
        collapseToNoteId = note.id;

      if (event.altKey) {
        const result = duplicateNotes(
          current.notes,
          baseSelection,
          0,
          current.clip.lengthTicks,
          nextNoteId,
        );
        const index = result.sourceIds.indexOf(note.id);
        const primaryCopy = result.copies[index];

        if (result.copies.length === 0 || primaryCopy === undefined) return;

        base = result.notes;
        selectedIds = result.copies.map((copy) => copy.id);
        primaryId = primaryCopy.id;
        duplicateOriginIds = [...baseSelection];
      } else if (!current.selectedIds.includes(note.id)) {
        current.setSelectedIds([note.id]);
      }

      sessionRef.current = {
        base,
        selectedIds,
        primaryId,
        startX: event.clientX,
        startY: event.clientY,
        ppq: current.ppq,
        pixelsPerQuarter: current.pixelsPerQuarter,
        snapEnabled: current.snapEnabled,
        snapTicks: current.snapTicks,
        lengthTicks: current.clip.lengthTicks,
        duplicateOriginIds,
        collapseToNoteId,
        started: false,
        draft: null,
      };
      setDragging(true);
    },
    [],
  );

  usePointerDragListeners({
    onMove: (event) => {
      const session = sessionRef.current;

      if (session === null) return;

      const dx = event.clientX - session.startX;
      const dy = event.clientY - session.startY;

      if (!session.started) {
        if (Math.hypot(dx, dy) < 2) return;

        session.started = true;

        if (session.duplicateOriginIds !== undefined)
          latest.current.setSelectedIds(session.selectedIds);
      }

      if (session.pixelsPerQuarter <= 0) return;

      const rawDeltaTicks = (dx / session.pixelsPerQuarter) * session.ppq;
      const deltaPitch = -Math.round(dy / MIDI_ROLL_ROW_HEIGHT);
      const next = moveNotes(
        session.base,
        session.selectedIds,
        session.primaryId,
        rawDeltaTicks,
        deltaPitch,
        session.snapEnabled,
        session.snapTicks,
        session.lengthTicks,
      );

      session.draft = notesEqual(next, session.base) ? null : next;
      setDraftNotes(session.draft);
    },
    onUp: () => {
      const session = sessionRef.current;

      if (session === null) return;

      clear();

      if (session.draft === null) {
        if (session.duplicateOriginIds !== undefined)
          latest.current.setSelectedIds(session.duplicateOriginIds);
        else if (session.collapseToNoteId !== undefined)
          latest.current.setSelectedIds([session.collapseToNoteId]);

        return;
      }

      void latest.current.commitNotes(session.draft);
    },
    onCancel: cancel,
    onEscape: cancel,
  });

  return { dragging, draftNotes, beginNotePointerDown, cancel };
}
