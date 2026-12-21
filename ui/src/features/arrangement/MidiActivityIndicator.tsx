import { useEffect, useState } from "react";
import type { ReactElement } from "react";

import type { ControlTrack } from "../../api/client";

interface MidiActivityIndicatorProps {
  readonly activity: NonNullable<ControlTrack["midiActivity"]>;
}

export function MidiActivityIndicator({
  activity,
}: MidiActivityIndicatorProps): ReactElement {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 250);

    return () => {
      clearInterval(timer);
    };
  }, []);

  const active =
    activity.lastActivityMs > 0 && now - activity.lastActivityMs < 1200;

  return (
    <span
      className={`arrangement-activity${active ? " arrangement-activity--on" : ""}`}
      data-testid="arrangement-midi-activity"
      data-active={active ? "true" : "false"}
      data-count={activity.count}
      data-last-activity-ms={activity.lastActivityMs}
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
