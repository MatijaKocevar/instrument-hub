import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { MutableRefObject } from "react";

import type {
  ControlArrangementMidiClip,
  ControlArrangementMidiNote,
} from "../../../../../api/client";
import { notesSignature } from "../utils/midi-roll-edits";

export const NOTE_EDIT_LOCK_MESSAGE =
  "Stop recording before editing notes — the piano roll is locked.";

export interface MidiRollNoteStateOptions {
  readonly clip: ControlArrangementMidiClip;
  readonly editingLocked: boolean;
  readonly onBlockedEdit?: ((message?: string) => void) | undefined;
}

export interface MidiRollNoteState {
  readonly notes: readonly ControlArrangementMidiNote[];
  readonly selectedIds: readonly string[];
  readonly setNotes: (notes: readonly ControlArrangementMidiNote[]) => void;
  readonly setSelectedIds: (ids: readonly string[]) => void;
  readonly setSelectedIdsUpdater: (
    update: (current: readonly string[]) => readonly string[],
  ) => void;
  readonly toggleNoteSelection: (noteId: string, additive: boolean) => void;
  readonly notesRef: MutableRefObject<readonly ControlArrangementMidiNote[]>;
  readonly error: string | null;
  readonly setError: (message: string | null) => void;
  readonly clearError: () => void;
  readonly showError: (message: string) => void;
  readonly guardEdit: (message?: string) => boolean;
}

export function useMidiRollNoteState({
  clip,
  editingLocked,
  onBlockedEdit,
}: MidiRollNoteStateOptions): MidiRollNoteState {
  const [notes, setNotesState] = useState<
    readonly ControlArrangementMidiNote[]
  >(clip.notes);
  const [selectedIds, setSelectedIdsState] = useState<readonly string[]>([]);
  const [error, setErrorState] = useState<string | null>(null);
  const notesRef = useRef<readonly ControlArrangementMidiNote[]>(notes);
  const signature = useMemo(() => notesSignature(clip.notes), [clip.notes]);

  notesRef.current = notes;

  useEffect(() => {
    setNotesState(clip.notes);
    notesRef.current = clip.notes;
    setSelectedIdsState((current) => {
      const ids = new Set(clip.notes.map((note) => note.id));
      const next = current.filter((id) => ids.has(id));

      return next.length === current.length ? current : next;
    });
  }, [clip.id, clip.notes, signature]);

  useEffect(() => {
    setSelectedIdsState([]);
    setErrorState(null);
  }, [clip.id]);

  const setNotes = useCallback(
    (next: readonly ControlArrangementMidiNote[]): void => {
      notesRef.current = next;
      setNotesState(next);
    },
    [],
  );

  const setSelectedIds = useCallback((ids: readonly string[]): void => {
    setSelectedIdsState(ids);
  }, []);

  const setSelectedIdsUpdater = useCallback(
    (update: (current: readonly string[]) => readonly string[]): void => {
      setSelectedIdsState((current) => update(current));
    },
    [],
  );

  const toggleNoteSelection = useCallback(
    (noteId: string, additive: boolean): void => {
      setSelectedIdsState((current) => {
        if (!additive)
          return current.length === 1 && current[0] === noteId
            ? current
            : [noteId];

        return current.includes(noteId)
          ? current.filter((id) => id !== noteId)
          : [...current, noteId];
      });
    },
    [],
  );

  const setError = useCallback((message: string | null): void => {
    setErrorState(message);
  }, []);

  const clearError = useCallback((): void => {
    setErrorState(null);
  }, []);

  const showError = useCallback((message: string): void => {
    setErrorState(message);
  }, []);

  const guardEdit = useCallback(
    (message?: string): boolean => {
      if (!editingLocked) return true;

      const text = message ?? NOTE_EDIT_LOCK_MESSAGE;

      setErrorState(text);
      onBlockedEdit?.(text);
      return false;
    },
    [editingLocked, onBlockedEdit],
  );

  return {
    notes,
    selectedIds,
    setNotes,
    setSelectedIds,
    setSelectedIdsUpdater,
    toggleNoteSelection,
    notesRef,
    error,
    setError,
    clearError,
    showError,
    guardEdit,
  };
}
