import type { ReactElement } from "react";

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
      className="audio-waveform-editor__tool-group"
      role="group"
      aria-label="Clip edit actions"
    >
      <button
        type="button"
        className="audio-waveform-editor__button"
        data-testid="audio-editor-split"
        title="Split audio clip at the playhead (Ctrl/Cmd+E)"
        disabled={editingLocked}
        onClick={onSplit}
      >
        Split
      </button>
      <button
        type="button"
        className="audio-waveform-editor__button"
        data-testid="audio-editor-duplicate"
        title="Duplicate selected clip (Ctrl/Cmd+D)"
        disabled={editingLocked}
        onClick={onDuplicate}
      >
        Duplicate
      </button>
      <button
        type="button"
        className="audio-waveform-editor__button audio-waveform-editor__button--danger"
        data-testid="audio-editor-delete"
        title="Delete selected clip (Delete/Backspace)"
        disabled={editingLocked}
        onClick={onDelete}
      >
        Delete
      </button>
      <button
        type="button"
        className="audio-waveform-editor__button"
        data-testid="audio-editor-undo"
        title="Undo (Ctrl/Cmd+Z)"
        disabled={editingLocked || !canUndo}
        onClick={onUndo}
      >
        Undo
      </button>
      <button
        type="button"
        className="audio-waveform-editor__button"
        data-testid="audio-editor-redo"
        title="Redo (Ctrl/Cmd+Y)"
        disabled={editingLocked || !canRedo}
        onClick={onRedo}
      >
        Redo
      </button>
      <label
        className="audio-waveform-editor__check"
        title="Audio clips do not loop in V1 — the audio clip model has no loop length"
      >
        <input
          type="checkbox"
          data-testid="audio-editor-loop"
          checked={false}
          disabled
          readOnly
        />
        <span>Loop n/a</span>
      </label>
    </div>
  );
}
