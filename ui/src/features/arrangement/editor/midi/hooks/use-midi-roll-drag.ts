import type { ControlArrangementMidiNote } from "../../../../../api/client";
import type {
  MidiRollDragMode,
  MidiRollDragOptions,
} from "../utils/midi-roll-drag-options";
import { useAddNoteDrag } from "./use-add-note-drag";
import { useLoopDrag } from "./use-loop-drag";
import { useNoteEditDrag } from "./use-note-edit-drag";
import { useNoteMoveDrag } from "./use-note-move-drag";

export interface MidiRollDragController {
  readonly dragMode: MidiRollDragMode | null;
  readonly draftNotes: readonly ControlArrangementMidiNote[] | null;
  readonly addDraft: ControlArrangementMidiNote | null;
  readonly loopDraft: number | null;
  readonly beginNotePointerDown: ReturnType<
    typeof useNoteMoveDrag
  >["beginNotePointerDown"];
  readonly beginResizePointerDown: ReturnType<
    typeof useNoteEditDrag
  >["beginResizePointerDown"];
  readonly beginVelocityPointerDown: ReturnType<
    typeof useNoteEditDrag
  >["beginVelocityPointerDown"];
  readonly beginGridPointerDown: ReturnType<
    typeof useAddNoteDrag
  >["beginGridPointerDown"];
  readonly beginLoopPointerDown: ReturnType<
    typeof useLoopDrag
  >["beginLoopPointerDown"];
  readonly cancelDrag: () => boolean;
}

export function useMidiRollDrag(
  options: MidiRollDragOptions,
): MidiRollDragController {
  const move = useNoteMoveDrag(options);
  const edit = useNoteEditDrag(options);
  const add = useAddNoteDrag(options);
  const loop = useLoopDrag(options);

  return {
    dragMode:
      (move.dragging ? "move" : null) ??
      edit.mode ??
      (add.active ? "add" : null) ??
      (loop.active ? "loop" : null),
    draftNotes: move.draftNotes ?? edit.draftNotes,
    addDraft: add.addDraft,
    loopDraft: loop.loopDraft,
    beginNotePointerDown: move.beginNotePointerDown,
    beginResizePointerDown: edit.beginResizePointerDown,
    beginVelocityPointerDown: edit.beginVelocityPointerDown,
    beginGridPointerDown: add.beginGridPointerDown,
    beginLoopPointerDown: loop.beginLoopPointerDown,
    cancelDrag: () =>
      move.cancel() || edit.cancel() || add.cancel() || loop.cancel(),
  };
}
