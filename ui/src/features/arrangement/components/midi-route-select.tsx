import { useMemo } from "react";
import type { ReactElement } from "react";

import type { ControlMidiState, ControlTrack } from "../../../api/client";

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

const SELECT_CLASS =
  "min-w-[0] h-[21px] border border-[var(--ab-line)] bg-[var(--ab-deep)] px-[3px] text-[10px] text-[var(--ab-text)] outline-none hover:border-[var(--ab-line-soft)] focus-visible:border-[var(--ab-orange)] [&_option]:bg-[var(--ab-row)] [&_option]:text-[var(--ab-text)] arrangement-route__select";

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
      className="flex min-w-[0] flex-[1] items-center gap-[3px] arrangement-route"
      data-testid="arrangement-midi-route"
      data-track-index={trackIndex}
    >
      <span className="flex-none whitespace-nowrap text-[9px] font-semibold tracking-[0.02em] text-[var(--ab-muted)] max-[900px]:hidden arrangement-route__label">
        MIDI In
      </span>
      <select
        className={`${SELECT_CLASS} w-[0] min-w-[58px] flex-auto max-[900px]:min-w-[44px] arrangement-route__select--source`}
        data-testid="arrangement-midi-source"
        data-track-index={trackIndex}
        aria-label={`MIDI input source for ${trackName}`}
        title={`MIDI input source for ${trackName}`}
        data-help="Choose which MIDI input feeds this track."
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
        className={`${SELECT_CLASS} w-[56px] flex-[0_0_56px] max-[900px]:w-[48px] max-[900px]:basis-[48px] arrangement-route__select--channel`}
        data-testid="arrangement-midi-channel"
        data-track-index={trackIndex}
        aria-label={`MIDI input channel for ${trackName}`}
        title={`MIDI input channel for ${trackName}`}
        data-help="Choose which MIDI channel this track listens to, or Omni for all channels."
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
