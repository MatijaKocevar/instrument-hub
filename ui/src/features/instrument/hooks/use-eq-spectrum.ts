import { useEffect, useRef, useState } from "react";

import type { ControlFxSpectrumState } from "../../../api/client";

const defaultPollIntervalMs = 40;

export function useEqSpectrum(
  slot: number,
  index: number,
  active: boolean,
  read:
    | ((slot: number, index: number) => Promise<ControlFxSpectrumState>)
    | undefined,
  pollIntervalMs = defaultPollIntervalMs,
): ControlFxSpectrumState | null {
  const [spectrum, setSpectrum] = useState<ControlFxSpectrumState | null>(null);
  const readRef = useRef(read);
  readRef.current = read;

  useEffect(() => {
    const reader = readRef.current;

    if (!active || reader === undefined) {
      setSpectrum(null);
      return;
    }

    let cancelled = false;
    let inFlight = false;

    const readOnce = async (): Promise<void> => {
      if (inFlight || cancelled) return;

      inFlight = true;

      try {
        const next = await reader(slot, index);

        if (!cancelled) setSpectrum(next);
      } catch {
        if (!cancelled) setSpectrum(null);
      } finally {
        inFlight = false;
      }
    };

    void readOnce();
    const timer = window.setInterval(() => {
      void readOnce();
    }, pollIntervalMs);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [active, index, pollIntervalMs, slot]);

  return spectrum;
}
