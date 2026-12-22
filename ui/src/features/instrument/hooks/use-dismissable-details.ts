import { useEffect, useRef, type RefObject } from "react";

export function useDismissableDetails<
  T extends HTMLDetailsElement,
>(): RefObject<T | null> {
  const ref = useRef<T | null>(null);

  useEffect(() => {
    const node = ref.current;

    if (node === null) return;

    const close = (): void => {
      node.open = false;
    };

    const onPointerDown = (event: PointerEvent): void => {
      if (!node.open) return;

      if (!node.contains(event.target as Node)) close();
    };

    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== "Escape" || !node.open) return;

      close();
      node.querySelector<HTMLElement>("summary")?.focus();
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  return ref;
}
