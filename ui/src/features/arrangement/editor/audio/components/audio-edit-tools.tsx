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
      className="inline-flex flex-wrap items-center gap-[4px] min-w-[0] p-[2px_6px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-inset)] audio-waveform-editor__tool-group"
      role="group"
      aria-label="Clip edit actions"
    >
      <button
        type="button"
        className="min-h-[23px] p-[1px_7px] [border:1px_solid_var(--ih-border-strong)] rounded-[4px] [background:var(--ih-panel-raised)] text-[var(--ih-text)] [font:inherit] text-[10px] font-semibold cursor-pointer [&:hover:not(:disabled)]:[border-color:var(--ih-accent)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:outline-offset-[1px] [&:disabled]:opacity-[0.4] [&:disabled]:cursor-not-allowed [.audio-waveform-editor\_\_placeholder_&]:pointer-events-auto audio-waveform-editor__button"
        data-testid="audio-editor-split"
        title="Split audio clip at the playhead (Ctrl/Cmd+E)"
        disabled={editingLocked}
        onClick={onSplit}
      >
        Split
      </button>
      <button
        type="button"
        className="min-h-[23px] p-[1px_7px] [border:1px_solid_var(--ih-border-strong)] rounded-[4px] [background:var(--ih-panel-raised)] text-[var(--ih-text)] [font:inherit] text-[10px] font-semibold cursor-pointer [&:hover:not(:disabled)]:[border-color:var(--ih-accent)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:outline-offset-[1px] [&:disabled]:opacity-[0.4] [&:disabled]:cursor-not-allowed [.audio-waveform-editor\_\_placeholder_&]:pointer-events-auto audio-waveform-editor__button"
        data-testid="audio-editor-duplicate"
        title="Duplicate selected clip (Ctrl/Cmd+D)"
        disabled={editingLocked}
        onClick={onDuplicate}
      >
        Duplicate
      </button>
      <button
        type="button"
        className="min-h-[23px] p-[1px_7px] [border:1px_solid_var(--ih-border-strong)] rounded-[4px] [background:var(--ih-panel-raised)] text-[var(--ih-text)] [font:inherit] text-[10px] font-semibold cursor-pointer [&:hover:not(:disabled)]:[border-color:var(--ih-accent)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:outline-offset-[1px] [&:disabled]:opacity-[0.4] [&:disabled]:cursor-not-allowed [.audio-waveform-editor\_\_placeholder_&]:pointer-events-auto audio-waveform-editor__button [&:hover:not(:disabled)]:[border-color:#e05d5d] [&:hover:not(:disabled)]:text-[#f2c4c4] audio-waveform-editor__button--danger"
        data-testid="audio-editor-delete"
        title="Delete selected clip (Delete/Backspace)"
        disabled={editingLocked}
        onClick={onDelete}
      >
        Delete
      </button>
      <button
        type="button"
        className="min-h-[23px] p-[1px_7px] [border:1px_solid_var(--ih-border-strong)] rounded-[4px] [background:var(--ih-panel-raised)] text-[var(--ih-text)] [font:inherit] text-[10px] font-semibold cursor-pointer [&:hover:not(:disabled)]:[border-color:var(--ih-accent)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:outline-offset-[1px] [&:disabled]:opacity-[0.4] [&:disabled]:cursor-not-allowed [.audio-waveform-editor\_\_placeholder_&]:pointer-events-auto audio-waveform-editor__button"
        data-testid="audio-editor-undo"
        title="Undo (Ctrl/Cmd+Z)"
        disabled={editingLocked || !canUndo}
        onClick={onUndo}
      >
        Undo
      </button>
      <button
        type="button"
        className="min-h-[23px] p-[1px_7px] [border:1px_solid_var(--ih-border-strong)] rounded-[4px] [background:var(--ih-panel-raised)] text-[var(--ih-text)] [font:inherit] text-[10px] font-semibold cursor-pointer [&:hover:not(:disabled)]:[border-color:var(--ih-accent)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:outline-offset-[1px] [&:disabled]:opacity-[0.4] [&:disabled]:cursor-not-allowed [.audio-waveform-editor\_\_placeholder_&]:pointer-events-auto audio-waveform-editor__button"
        data-testid="audio-editor-redo"
        title="Redo (Ctrl/Cmd+Y)"
        disabled={editingLocked || !canRedo}
        onClick={onRedo}
      >
        Redo
      </button>
      <label
        className="inline-flex items-center gap-[3px] text-[var(--ih-dim)] text-[10px] whitespace-nowrap [&_input]:w-[13px] [&_input]:h-[13px] [&_input]:m-[0] [&_input]:[accent-color:var(--ih-accent)] audio-waveform-editor__check"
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
