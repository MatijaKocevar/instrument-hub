import { useCallback } from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";

interface UseAudioEditorKeysOptions {
  readonly cancelDrag: () => boolean;
  readonly onClose: () => void;
  readonly onDelete: () => void;
  readonly onBlockedEdit: (message?: string) => void;
  readonly editingLocked: boolean;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  readonly onUndo: () => void;
  readonly onRedo: () => void;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;

  const tag = target.tagName;

  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;

  return target.isContentEditable;
}

export function useAudioEditorKeys({
  cancelDrag,
  onClose,
  onDelete,
  onBlockedEdit,
  editingLocked,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
}: UseAudioEditorKeysOptions): {
  readonly onRootKeyDown: (event: ReactKeyboardEvent<HTMLElement>) => void;
} {
  const onRootKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLElement>): void => {
      if (isEditableTarget(event.target)) return;

      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();

        if (cancelDrag()) return;

        onClose();
        return;
      }

      if (event.key === "Delete" || event.key === "Backspace") {
        if (
          event.target instanceof HTMLElement &&
          event.target.tagName === "BUTTON"
        )
          return;

        event.preventDefault();
        event.stopPropagation();

        if (editingLocked) onBlockedEdit();
        else onDelete();

        return;
      }

      const modifier = event.metaKey || event.ctrlKey;

      if (!modifier || event.altKey) return;

      const key = event.key.toLowerCase();

      if (key !== "z" && key !== "y") return;

      if (editingLocked) {
        event.preventDefault();
        event.stopPropagation();
        onBlockedEdit();
        return;
      }

      const redo = key === "y" || event.shiftKey;

      if (redo) {
        if (!canRedo) return;

        event.preventDefault();
        event.stopPropagation();
        onRedo();
        return;
      }

      if (!canUndo) return;

      event.preventDefault();
      event.stopPropagation();
      onUndo();
    },
    [
      canRedo,
      canUndo,
      cancelDrag,
      editingLocked,
      onBlockedEdit,
      onClose,
      onDelete,
      onRedo,
      onUndo,
    ],
  );

  return { onRootKeyDown };
}
