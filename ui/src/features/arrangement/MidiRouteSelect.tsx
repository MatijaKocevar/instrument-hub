import { useMemo } from "react";
import type { ReactElement } from "react";

import type { ControlMidiState, ControlTrack } from "../../api/client";

type RoutingSource = ControlMidiState["routingSources"][number];
type MidiInput = NonNullable<ControlTrack["midiInput"]>;

const FALLBACK_SOURCE: RoutingSource = {
  id: "all",
  name: "All inputs",
  kind: "all",
  available: true,
};

const CHANNELS = Array.from({ length: 16 }, (_, index) => index + 1);

interface MidiRouteSelectProps {
  readonly trackIndex: number;
  readonly trackName: string;
  readonly value: MidiInput;
  readonly sources: readonly RoutingSource[];
  readonly onCommit: (value: MidiInput) => void;
}

export function MidiRouteSelect({
  trackIndex,
  trackName,
  value,
  sources,
  onCommit,
}: MidiRouteSelectProps): ReactElement {
  const options = useMemo(() => {
    const base = sources.length > 0 ? sources : [FALLBACK_SOURCE];
    const hasCurrent = base.some((source) => source.id === value.source);

    if (hasCurrent) return base;

    return [
      {
        id: value.source,
        name: value.source,
        kind: "input" as const,
        available: false,
      },
      ...base,
    ];
  }, [sources, value.source]);

  return (
    <div
      className="arrangement-route"
      data-testid="arrangement-midi-route"
      data-track-index={trackIndex}
    >
      <span className="arrangement-route__label">MIDI In</span>
      <select
        className="arrangement-route__select arrangement-route__select--source"
        data-testid="arrangement-midi-source"
        data-track-index={trackIndex}
        aria-label={`MIDI input source for ${trackName}`}
        title={`MIDI input source for ${trackName}`}
        value={value.source}
        onChange={(event) => {
          onCommit({
            source: event.currentTarget.value,
            channel: value.channel,
          });
        }}
      >
        {options.map((source) => (
          <option key={source.id} value={source.id}>
            {source.available ? source.name : `${source.name} (unavailable)`}
          </option>
        ))}
      </select>
      <select
        className="arrangement-route__select arrangement-route__select--channel"
        data-testid="arrangement-midi-channel"
        data-track-index={trackIndex}
        aria-label={`MIDI input channel for ${trackName}`}
        title={`MIDI input channel for ${trackName}`}
        value={value.channel}
        onChange={(event) => {
          const channel = Number(event.currentTarget.value);

          onCommit({
            source: value.source,
            channel: Number.isInteger(channel) && channel > 0 ? channel : 0,
          });
        }}
      >
        <option value={0}>Omni</option>
        {CHANNELS.map((channel) => (
          <option key={channel} value={channel}>
            Ch {channel}
          </option>
        ))}
      </select>
    </div>
  );
}
