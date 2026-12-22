import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type { CSSProperties, KeyboardEvent, RefObject } from "react";

export interface FloatingMenu {
  readonly ref: RefObject<HTMLDivElement | null>;
  readonly style: CSSProperties;
  readonly onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => void;
}

const MENU_MARGIN = 8;

export function useFloatingMenu(
  x: number,
  y: number,
  onClose: () => void,
): FloatingMenu {
  const ref = useRef<HTMLDivElement | null>(null);
  const [position, setPosition] = useState({ left: x, top: y });
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useLayoutEffect(() => {
    const menu = ref.current;

    if (menu === null) return;

    const rect = menu.getBoundingClientRect();
    const left = Math.max(
      MENU_MARGIN,
      Math.min(x, window.innerWidth - rect.width - MENU_MARGIN),
    );
    const top = Math.max(
      MENU_MARGIN,
      Math.min(y, window.innerHeight - rect.height - MENU_MARGIN),
    );

    setPosition({ left, top });
  }, [x, y]);

  useEffect(() => {
    const menu = ref.current;

    if (menu === null) return undefined;

    const previous =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const first = menu.querySelector<HTMLButtonElement>(
      '[role="menuitem"]:not(:disabled)',
    );

    (first ?? menu).focus({ preventScroll: true });

    return () => {
      if (previous !== null && previous.isConnected)
        previous.focus({ preventScroll: true });
    };
  }, []);

  const onKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>): void => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        closeRef.current();
        return;
      }

      if (event.key === "Tab") {
        event.preventDefault();
        closeRef.current();
        return;
      }

      if (
        event.key !== "ArrowDown" &&
        event.key !== "ArrowUp" &&
        event.key !== "Home" &&
        event.key !== "End"
      )
        return;

      const menu = ref.current;

      if (menu === null) return;

      const items = Array.from(
        menu.querySelectorAll<HTMLButtonElement>(
          '[role="menuitem"]:not(:disabled)',
        ),
      );

      if (items.length === 0) return;

      event.preventDefault();
      event.stopPropagation();
      const currentIndex =
        document.activeElement instanceof HTMLButtonElement
          ? items.indexOf(document.activeElement)
          : -1;
      let nextIndex = 0;

      if (event.key === "End") nextIndex = items.length - 1;
      else if (event.key === "ArrowDown")
        nextIndex = currentIndex < 0 ? 0 : (currentIndex + 1) % items.length;
      else if (event.key === "ArrowUp")
        nextIndex =
          currentIndex < 0
            ? items.length - 1
            : (currentIndex - 1 + items.length) % items.length;

      items[nextIndex]?.focus({ preventScroll: true });
    },
    [],
  );

  return { ref, style: position, onKeyDown };
}
