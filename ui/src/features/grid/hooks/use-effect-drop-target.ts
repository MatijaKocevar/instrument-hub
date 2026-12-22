import { useEffect, useRef } from "react";

import {
  EFFECT_DROP_EVENT,
  type EffectDragPayload,
} from "../utils/effect-drag";

export function useEffectDropTarget<T extends Element>(
  onDrop: (payload: EffectDragPayload) => void,
) {
  const ref = useRef<T | null>(null);
  const handler = useRef(onDrop);
  handler.current = onDrop;

  useEffect(() => {
    const target = ref.current;

    if (target === null) return undefined;

    const listener = (event: Event): void => {
      const payload = (event as CustomEvent<EffectDragPayload>).detail;

      if (
        payload === null ||
        typeof payload !== "object" ||
        typeof payload.id !== "string"
      )
        return;

      handler.current(payload);
    };

    target.addEventListener(EFFECT_DROP_EVENT, listener);

    return () => {
      target.removeEventListener(EFFECT_DROP_EVENT, listener);
    };
  }, []);

  return ref;
}
