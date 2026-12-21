import { useMemo } from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";

import type { ArrangementClipPatch } from "../../../../api/arrangement";
import type {
  ControlArrangementMidiClip,
  ControlArrangementMidiNote,
} from "../../../../api/client";
import type { TimeSignature } from "../../timelineModel";
import { centerPitchForNotes, loopLengthOf } from "./midiRollGeometry";
import { useMidiRollContextMenu } from "./useMidiRollContextMenu";
import type { MidiRollContextMenuController } from "./useMidiRollContextMenu";
import { useMidiRollDrag } from "./useMidiRollDrag";
import type { MidiRollDragController } from "./useMidiRollDrag";
import { useMidiRollFocus } from "./useMidiRollFocus";
import type { MidiRollFocus } from "./useMidiRollFocus";
import { useMidiRollKeys } from "./useMidiRollKeys";
import { useMidiRollNotes } from "./useMidiRollNotes";
import type { MidiRollNotesController } from "./useMidiRollNotes";
import { useMidiRollQuantizeState } from "./useMidiRollQuantizeState";
import type { MidiRollQuantizeState } from "./useMidiRollQuantizeState";
import { useMidiRollViewport } from "./useMidiRollViewport";
import type { MidiRollViewport } from "./useMidiRollViewport";

export interface MidiRollEditorOptions {
  readonly clip: ControlArrangementMidiClip;
  readonly ppq: number;
  readonly timeSignature: TimeSignature;
  readonly snapEnabled: boolean;
  readonly snapTicks: number;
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
  readonly onClose: () => void;
}

export interface MidiRollEditorController {
  readonly focus: MidiRollFocus;
  readonly notesCtl: MidiRollNotesController;
  readonly viewport: MidiRollViewport;
  readonly drag: MidiRollDragController;
  readonly quantize: MidiRollQuantizeState;
  readonly menuCtl: MidiRollContextMenuController;
  readonly onRootKeyDown: (event: ReactKeyboardEvent<HTMLElement>) => void;
  readonly displayNotes: readonly ControlArrangementMidiNote[];
  readonly loopEnabled: boolean;
  readonly loopLength: number;
  readonly onLoopKeyDown: (event: ReactKeyboardEvent<HTMLElement>) => void;
  readonly onApplyQuantize: () => void;
  readonly onSetLoopLength: (loopLengthTicks: number | null) => void;
  readonly onCommitVelocity: (
    notes: readonly ControlArrangementMidiNote[],
  ) => void;
}

export function useMidiRollEditor({
  clip,
  ppq,
  snapEnabled,
  snapTicks,
  editingLocked,
  onReplaceNotes,
  onQuantizeNotes,
  onUpdateClip,
  onBlockedEdit,
  onClose,
}: MidiRollEditorOptions): MidiRollEditorController {
  const focus = useMidiRollFocus(clip.id);
  const notesCtl = useMidiRollNotes({
    clip,
    editingLocked,
    onReplaceNotes,
    onQuantizeNotes,
    onUpdateClip,
    onBlockedEdit,
  });
  const centerPitch = useMemo(
    () => centerPitchForNotes(clip.notes.map((note) => note.pitch)),
    [clip.notes],
  );
  const viewport = useMidiRollViewport({
    clipId: clip.id,
    lengthTicks: clip.lengthTicks,
    ppq,
    centerPitch,
  });
  const drag = useMidiRollDrag({
    clip,
    notes: notesCtl.notes,
    selectedIds: notesCtl.selectedIds,
    ppq,
    pixelsPerQuarter: viewport.zoom,
    snapEnabled,
    snapTicks,
    setSelectedIds: notesCtl.setSelectedIds,
    toggleNoteSelection: notesCtl.toggleNoteSelection,
    guardEdit: notesCtl.guardEdit,
    commitNotes: notesCtl.commitNotes,
    onSetLoopLength: notesCtl.setLoopLength,
  });
  const quantize = useMidiRollQuantizeState(ppq, snapTicks);
  const menuCtl = useMidiRollContextMenu({
    clip,
    ppq,
    pixelsPerQuarter: viewport.zoom,
    snapEnabled,
    snapTicks,
    notes: notesCtl.notes,
    selectedIds: notesCtl.selectedIds,
    setSelectedIds: notesCtl.setSelectedIds,
    guardEdit: notesCtl.guardEdit,
    commitNotes: notesCtl.commitNotes,
    deleteSelected: notesCtl.deleteSelected,
    duplicateSelected: notesCtl.duplicateSelected,
  });
  const keys = useMidiRollKeys({
    rootRef: focus.rootRef,
    menu: menuCtl.menu,
    closeMenu: menuCtl.closeMenu,
    cancelDrag: drag.cancelDrag,
    deleteSelected: notesCtl.deleteSelected,
    onClose,
  });
  const displayNotes = drag.draftNotes ?? notesCtl.notes;
  const clipLoopLength = loopLengthOf(clip);
  const loopEnabled = clipLoopLength !== undefined || drag.loopDraft !== null;
  const loopLength = drag.loopDraft ?? clipLoopLength ?? clip.lengthTicks;

  const onLoopKeyDown = (event: ReactKeyboardEvent<HTMLElement>): void => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;

    event.preventDefault();
    event.stopPropagation();

    if (!notesCtl.guardEdit()) return;

    const step =
      snapEnabled && snapTicks > 0
        ? snapTicks
        : Math.max(1, Math.round(ppq / 4));
    const direction = event.key === "ArrowRight" ? 1 : -1;
    const next = Math.min(
      clip.lengthTicks,
      Math.max(1, loopLength + direction * step),
    );

    if (next !== loopLength) void notesCtl.setLoopLength(next);
  };

  return {
    focus,
    notesCtl,
    viewport,
    drag,
    quantize,
    menuCtl,
    onRootKeyDown: keys.onRootKeyDown,
    displayNotes,
    loopEnabled,
    loopLength,
    onLoopKeyDown,
    onApplyQuantize: () => {
      void notesCtl.applyQuantize(
        quantize.quantizeGrid,
        quantize.quantizeDurations,
      );
    },
    onSetLoopLength: (value) => {
      void notesCtl.setLoopLength(value);
    },
    onCommitVelocity: (next) => {
      void notesCtl.commitNotes(next);
    },
  };
}
