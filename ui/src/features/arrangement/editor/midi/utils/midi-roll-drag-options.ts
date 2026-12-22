import type {
  ControlArrangementMidiClip,
  ControlArrangementMidiNote,
} from "../../../../../api/client";

export type MidiRollDragMode = "move" | "resize" | "add" | "velocity" | "loop";

export interface MidiRollDragOptions {
  readonly clip: ControlArrangementMidiClip;
  readonly notes: readonly ControlArrangementMidiNote[];
  readonly selectedIds: readonly string[];
  readonly ppq: number;
  readonly pixelsPerQuarter: number;
  readonly snapEnabled: boolean;
  readonly snapTicks: number;
  readonly setSelectedIds: (ids: readonly string[]) => void;
  readonly toggleNoteSelection: (noteId: string, additive: boolean) => void;
  readonly guardEdit: (message?: string) => boolean;
  readonly commitNotes: (
    next: readonly ControlArrangementMidiNote[],
  ) => Promise<boolean>;
  readonly onSetLoopLength: (loopLengthTicks: number) => Promise<boolean>;
}

export function gridContentRect(target: EventTarget | null): DOMRect | null {
  if (!(target instanceof Element)) return null;

  const content = target.closest('[data-testid="piano-roll-grid-content"]');

  return content instanceof HTMLElement
    ? content.getBoundingClientRect()
    : null;
}
