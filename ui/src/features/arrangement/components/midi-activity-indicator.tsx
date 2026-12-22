import { useEffect, useRef, useState } from "react";
import type { ReactElement } from "react";

import { useMeterStore } from "../../grid";
import type { MeterSnapshot } from "../../grid";

import type { ControlTrack } from "../../../api/client";

interface MidiActivityIndicatorProps {
  readonly activity: NonNullable<ControlTrack["midiActivity"]>;
  readonly slot?: number;
}

const ACTIVE_WINDOW_MS = 1200;
const PEAK_ACTIVE_THRESHOLD = 0.0001;

function hasActivePeak(
  snapshot: MeterSnapshot,
  slot: number | undefined,
): boolean {
  if (slot === undefined || !snapshot.connected) return false;

  return (snapshot.slots[slot]?.peak ?? 0) > PEAK_ACTIVE_THRESHOLD;
}

export function MidiActivityIndicator({
  activity,
  slot,
}: MidiActivityIndicatorProps): ReactElement {
  const meters = useMeterStore();
  const [peakActive, setPeakActive] = useState(() =>
    hasActivePeak(meters.getSnapshot(), slot),
  );
  const peakActiveRef = useRef(peakActive);

  useEffect(() => {
    const apply = (): void => {
      const next = hasActivePeak(meters.getSnapshot(), slot);

      if (next === peakActiveRef.current) return;

      peakActiveRef.current = next;
      setPeakActive(next);
    };

    apply();

    return meters.subscribe(apply);
  }, [meters, slot]);

  const [now, setNow] = useState(() => Date.now());
  const lastActivityMs = activity.lastActivityMs;

  useEffect(() => {
    if (lastActivityMs <= 0) return undefined;

    const remaining = lastActivityMs + ACTIVE_WINDOW_MS - Date.now();

    if (remaining <= 0) {
      setNow(Date.now());
      return undefined;
    }

    setNow(Date.now());
    const timer = window.setTimeout(() => {
      setNow(Date.now());
    }, remaining + 10);

    return () => {
      window.clearTimeout(timer);
    };
  }, [lastActivityMs]);

  const active =
    peakActive ||
    (lastActivityMs > 0 && now - lastActivityMs < ACTIVE_WINDOW_MS);

  return (
    <span
      className={`inline-flex items-center justify-center w-[16px] h-[16px] flex-none arrangement-activity${active ? " arrangement-activity--on" : ""}`}
      data-testid="arrangement-midi-activity"
      data-active={active ? "true" : "false"}
      data-count={activity.count}
      data-last-activity-ms={activity.lastActivityMs}
      role="img"
      title={
        activity.count > 0
          ? `${String(activity.count)} routed MIDI messages`
          : "No routed MIDI activity"
      }
      aria-label={active ? "MIDI activity detected" : "No recent MIDI activity"}
    >
      <span
        className="w-[8px] h-[8px] [border:1px_solid_#555] rounded-[999px] [background:#1f1f1f] [transition:background-color_80ms_linear,_box-shadow_80ms_linear] [.arrangement-activity--on_&]:[border-color:#93d693] [.arrangement-activity--on_&]:[background:var(--ih-success)] [.arrangement-activity--on_&]:shadow-[0_0_7px_rgb(121_188_121_/_80%)] motion-reduce:[transition:none] arrangement-activity__dot"
        aria-hidden="true"
      />
    </span>
  );
}
