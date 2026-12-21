import { useEffect, useRef } from "react";

export interface PointerDragListeners {
  readonly onMove: (event: PointerEvent) => void;
  readonly onUp: () => void;
  readonly onCancel: () => void;
  readonly onEscape: () => boolean;
}

export function usePointerDragListeners(handlers: PointerDragListeners): void {
  const latest = useRef(handlers);

  latest.current = handlers;

  useEffect(() => {
    const onMove = (event: PointerEvent): void => {
      latest.current.onMove(event);
    };
    const onUp = (): void => {
      latest.current.onUp();
    };
    const onCancel = (): void => {
      latest.current.onCancel();
    };
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== "Escape" || event.defaultPrevented) return;

      if (latest.current.onEscape()) {
        event.preventDefault();
        event.stopPropagation();
      }
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    window.addEventListener("keydown", onKeyDown, true);

    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      window.removeEventListener("keydown", onKeyDown, true);
    };
  }, []);
}
