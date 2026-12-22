import { useEffect, useState } from "react";
import type { ReactElement } from "react";

import type { ControlTrack } from "../../api/client";

interface MidiActivityIndicatorProps {
  readonly activity: NonNullable<ControlTrack["midiActivity"]>;
}

const ACTIVE_WINDOW_MS = 1200;

export function MidiActivityIndicator({
  activity,
}: MidiActivityIndicatorProps): ReactElement {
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

  const active = lastActivityMs > 0 && now - lastActivityMs < ACTIVE_WINDOW_MS;

  return (
    <span
      className={`arrangement-activity${active ? " arrangement-activity--on" : ""}`}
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
      <span className="arrangement-activity__dot" aria-hidden="true" />
    </span>
  );
}
