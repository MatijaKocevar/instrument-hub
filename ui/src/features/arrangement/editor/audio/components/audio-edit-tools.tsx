import type { ReactElement } from "react";

import { AB_BUTTON, cx } from "../../../../../ui";

interface AudioEditToolsProps {
  readonly editingLocked: boolean;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  readonly onSplit: () => void;
  readonly onDuplicate: () => void;
  readonly onDelete: () => void;
  readonly onUndo: () => void;
  readonly onRedo: () => void;
}

export function AudioEditTools({
  editingLocked,
  canUndo,
  canRedo,
  onSplit,
  onDuplicate,
  onDelete,
  onUndo,
  onRedo,
}: AudioEditToolsProps): ReactElement {
  return (
    <div
      className="inline-flex min-w-[0] flex-wrap items-center gap-[4px] border-r border-[var(--ab-line)] pr-[6px] last:border-r-0 last:pr-0 audio-waveform-editor__tool-group"
      role="group"
      aria-label="Clip edit actions"
    >
      <button
        type="button"
        className={cx(AB_BUTTON, "audio-waveform-editor__button")}
        data-testid="audio-editor-split"
        data-help="Split the selected audio clip at the playhead."
        title="Split audio clip at the playhead (Ctrl/Cmd+E)"
        disabled={editingLocked}
        onClick={onSplit}
      >
        Split
      </button>
      <button
        type="button"
        className={cx(AB_BUTTON, "audio-waveform-editor__button")}
        data-testid="audio-editor-duplicate"
        data-help="Duplicate the selected audio clip."
        title="Duplicate selected clip (Ctrl/Cmd+D)"
        disabled={editingLocked}
        onClick={onDuplicate}
      >
        Duplicate
      </button>
      <button
        type="button"
        className={cx(
          AB_BUTTON,
          "audio-waveform-editor__button audio-waveform-editor__button--danger",
        )}
        data-testid="audio-editor-delete"
        data-help="Delete the selected audio clip from the arrangement."
        title="Delete selected clip (Delete/Backspace)"
        disabled={editingLocked}
        onClick={onDelete}
      >
        Delete
      </button>
      <button
        type="button"
        className={cx(AB_BUTTON, "audio-waveform-editor__button")}
        data-testid="audio-editor-undo"
        data-help="Undo the last arrangement edit."
        title="Undo (Ctrl/Cmd+Z)"
        disabled={editingLocked || !canUndo}
        onClick={onUndo}
      >
        Undo
      </button>
      <button
        type="button"
        className={cx(AB_BUTTON, "audio-waveform-editor__button")}
        data-testid="audio-editor-redo"
        data-help="Redo the last undone arrangement edit."
        title="Redo (Ctrl/Cmd+Y)"
        disabled={editingLocked || !canRedo}
        onClick={onRedo}
      >
        Redo
      </button>
      <label
        className="inline-flex items-center gap-[3px] text-[10px] text-[var(--ab-dim)] whitespace-nowrap [&_input]:m-0 [&_input]:h-[12px] [&_input]:w-[12px] [&_input]:[accent-color:var(--ab-orange)] audio-waveform-editor__check"
        title="Audio clips do not loop in V1 — the audio clip model has no loop length"
      >
        <input
          type="checkbox"
          data-testid="audio-editor-loop"
          data-help="Audio clips do not loop in this version."
          checked={false}
          disabled
          readOnly
        />
        <span>Loop n/a</span>
      </label>
    </div>
  );
}
