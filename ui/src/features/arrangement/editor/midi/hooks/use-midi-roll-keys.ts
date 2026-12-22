import { useCallback, useEffect, useRef } from "react";
import type { KeyboardEvent as ReactKeyboardEvent, RefObject } from "react";

import type { PianoRollMenuState } from "../components/piano-roll-context-menu";

interface UseMidiRollKeysOptions {
  readonly rootRef: RefObject<HTMLElement | null>;
  readonly menu: PianoRollMenuState | null;
  readonly closeMenu: () => void;
  readonly cancelDrag: () => boolean;
  readonly deleteSelected: () => Promise<void>;
  readonly onClose: () => void;
}

interface KeyState {
  readonly menu: PianoRollMenuState | null;
  readonly closeMenu: () => void;
  readonly cancelDrag: () => boolean;
  readonly onClose: () => void;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;

  const tag = target.tagName;

  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;

  return target.isContentEditable;
}

export function useMidiRollKeys({
  rootRef,
  menu,
  closeMenu,
  cancelDrag,
  deleteSelected,
  onClose,
}: UseMidiRollKeysOptions): {
  readonly onRootKeyDown: (event: ReactKeyboardEvent<HTMLElement>) => void;
} {
  const latest = useRef<KeyState>({ menu, closeMenu, cancelDrag, onClose });

  latest.current = { menu, closeMenu, cancelDrag, onClose };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (isEditableTarget(event.target)) return;
      if (rootRef.current?.contains(document.activeElement) === true) return;

      const current = latest.current;

      if (current.cancelDrag()) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }

      if (current.menu !== null) {
        current.closeMenu();
        event.preventDefault();
        event.stopPropagation();
        return;
      }

      current.onClose();
      event.preventDefault();
      event.stopPropagation();
    };

    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [rootRef]);

  const onRootKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLElement>): void => {
      if (isEditableTarget(event.target)) return;

      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();

        if (cancelDrag()) return;
        if (menu !== null) {
          closeMenu();
          return;
        }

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
        void deleteSelected();
      }
    },
    [cancelDrag, closeMenu, deleteSelected, menu, onClose],
  );

  return { onRootKeyDown };
}
