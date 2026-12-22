import type { ArrangementClipPatch } from "../../../../../api/arrangement";
import type {
  ControlArrangementMidiClip,
  ControlArrangementMidiNote,
} from "../../../../../api/client";
import { useMidiRollNoteCommits } from "./use-midi-roll-note-commits";
import { useMidiRollNoteState } from "./use-midi-roll-note-state";
import { useMidiRollQuantizeLoop } from "./use-midi-roll-quantize-loop";

export interface MidiRollNotesOptions {
  readonly clip: ControlArrangementMidiClip;
  readonly editingLocked: boolean;
  readonly onReplaceNotes: (
    clipId: string,
    notes: readonly ControlArrangementMidiNote[],
  ) => Promise<boolean>;
  readonly onQuantizeNotes: (
    clipId: string,
    gridTicks: number,
    quantizeDurations: boolean,
  ) => Promise<boolean>;
  readonly onUpdateClip: (
    clipId: string,
    patch: ArrangementClipPatch,
  ) => Promise<boolean>;
  readonly onBlockedEdit?: ((message?: string) => void) | undefined;
}

export interface MidiRollNotesController {
  readonly notes: readonly ControlArrangementMidiNote[];
  readonly selectedIds: readonly string[];
  readonly setSelectedIds: (ids: readonly string[]) => void;
  readonly toggleNoteSelection: (noteId: string, additive: boolean) => void;
  readonly error: string | null;
  readonly clearError: () => void;
  readonly showError: (message: string) => void;
  readonly guardEdit: (message?: string) => boolean;
  readonly quantizeBusy: boolean;
  readonly commitNotes: (
    next: readonly ControlArrangementMidiNote[],
  ) => Promise<boolean>;
  readonly deleteSelected: () => Promise<void>;
  readonly duplicateSelected: (shiftTicks: number) => Promise<void>;
  readonly applyQuantize: (
    gridTicks: number,
    quantizeDurations: boolean,
  ) => Promise<boolean>;
  readonly setLoopLength: (loopLengthTicks: number | null) => Promise<boolean>;
}

export function useMidiRollNotes({
  clip,
  editingLocked,
  onReplaceNotes,
  onQuantizeNotes,
  onUpdateClip,
  onBlockedEdit,
}: MidiRollNotesOptions): MidiRollNotesController {
  const state = useMidiRollNoteState({
    clip,
    editingLocked,
    onBlockedEdit,
  });
  const commits = useMidiRollNoteCommits({
    clip,
    editingLocked,
    state,
    onReplaceNotes,
    onBlockedEdit,
  });
  const quantizeLoop = useMidiRollQuantizeLoop({
    clip,
    state,
    onQuantizeNotes,
    onUpdateClip,
  });

  return {
    notes: state.notes,
    selectedIds: state.selectedIds,
    setSelectedIds: state.setSelectedIds,
    toggleNoteSelection: state.toggleNoteSelection,
    error: state.error,
    clearError: state.clearError,
    showError: state.showError,
    guardEdit: state.guardEdit,
    quantizeBusy: quantizeLoop.quantizeBusy,
    commitNotes: commits.commitNotes,
    deleteSelected: commits.deleteSelected,
    duplicateSelected: commits.duplicateSelected,
    applyQuantize: quantizeLoop.applyQuantize,
    setLoopLength: quantizeLoop.setLoopLength,
  };
}
