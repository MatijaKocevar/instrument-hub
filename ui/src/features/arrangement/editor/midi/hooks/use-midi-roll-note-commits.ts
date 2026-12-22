import { useCallback } from "react";

import type {
  ControlArrangementMidiClip,
  ControlArrangementMidiNote,
} from "../../../../../api/client";
import {
  duplicateNotes,
  nextNoteId,
  notesEqual,
} from "../utils/midi-roll-edits";
import { NOTE_EDIT_LOCK_MESSAGE } from "./use-midi-roll-note-state";
import type { MidiRollNoteState } from "./use-midi-roll-note-state";

export interface MidiRollNoteCommits {
  readonly commitNotes: (
    next: readonly ControlArrangementMidiNote[],
  ) => Promise<boolean>;
  readonly deleteSelected: () => Promise<void>;
  readonly duplicateSelected: (shiftTicks: number) => Promise<void>;
}

interface Options {
  readonly clip: ControlArrangementMidiClip;
  readonly editingLocked: boolean;
  readonly state: MidiRollNoteState;
  readonly onReplaceNotes: (
    clipId: string,
    notes: readonly ControlArrangementMidiNote[],
  ) => Promise<boolean>;
  readonly onBlockedEdit?: ((message?: string) => void) | undefined;
}

export function useMidiRollNoteCommits({
  clip,
  editingLocked,
  state,
  onReplaceNotes,
  onBlockedEdit,
}: Options): MidiRollNoteCommits {
  const {
    notesRef,
    selectedIds,
    setNotes,
    setSelectedIds,
    setSelectedIdsUpdater,
    guardEdit,
    setError,
  } = state;

  const commitNotes = useCallback(
    async (next: readonly ControlArrangementMidiNote[]): Promise<boolean> => {
      const previous = notesRef.current;

      if (notesEqual(previous, next)) return true;

      if (editingLocked) {
        setError(NOTE_EDIT_LOCK_MESSAGE);
        onBlockedEdit?.(NOTE_EDIT_LOCK_MESSAGE);
        return false;
      }

      setError(null);
      setNotes(next);

      const ok = await onReplaceNotes(clip.id, next);

      if (!ok) {
        setNotes(previous);
        setSelectedIdsUpdater((current) =>
          current.filter((id) => previous.some((note) => note.id === id)),
        );
        setError(
          "Could not save note edits — reverted to the last saved clip.",
        );
      }

      return ok;
    },
    [
      clip.id,
      editingLocked,
      notesRef,
      onBlockedEdit,
      onReplaceNotes,
      setError,
      setNotes,
      setSelectedIdsUpdater,
    ],
  );

  const deleteSelected = useCallback(async (): Promise<void> => {
    if (!guardEdit()) return;

    const ids = selectedIds;

    if (ids.length === 0) return;

    const selected = new Set(ids);
    const next = notesRef.current.filter((note) => !selected.has(note.id));

    setSelectedIdsUpdater((current) =>
      current.filter((id) => next.some((note) => note.id === id)),
    );
    await commitNotes(next);
  }, [commitNotes, guardEdit, notesRef, selectedIds, setSelectedIdsUpdater]);

  const duplicateSelected = useCallback(
    async (shiftTicks: number): Promise<void> => {
      if (!guardEdit()) return;

      const result = duplicateNotes(
        notesRef.current,
        selectedIds,
        shiftTicks,
        clip.lengthTicks,
        nextNoteId,
      );

      if (result.copies.length === 0) return;

      setSelectedIds(result.copies.map((copy) => copy.id));
      await commitNotes(result.notes);
    },
    [
      clip.lengthTicks,
      commitNotes,
      guardEdit,
      notesRef,
      selectedIds,
      setSelectedIds,
    ],
  );

  return { commitNotes, deleteSelected, duplicateSelected };
}
