import { useLayoutEffect, useRef } from "react";
import type { PointerEvent as ReactPointerEvent, RefObject } from "react";

export interface MidiRollFocus {
  readonly rootRef: RefObject<HTMLElement | null>;
  readonly onPointerDownCapture: (
    event: ReactPointerEvent<HTMLElement>,
  ) => void;
}

export function useMidiRollFocus(clipId: string): MidiRollFocus {
  const rootRef = useRef<HTMLElement | null>(null);

  useLayoutEffect(() => {
    rootRef.current?.focus({ preventScroll: true });
  }, [clipId]);

  const onPointerDownCapture = (
    event: ReactPointerEvent<HTMLElement>,
  ): void => {
    const target = event.target;

    if (
      target instanceof Element &&
      target.closest("button, input, select, textarea, a, label") !== null
    )
      return;

    rootRef.current?.focus({ preventScroll: true });
  };

  return { rootRef, onPointerDownCapture };
}
