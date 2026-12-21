import type { ReactElement } from "react";

import type { ControlMidiState, ControlTrack } from "../../api/client";
import type { ArrangementLaneTrack } from "./arrangementTypes";
import { TrackHeaderRow } from "./TrackHeaderRow";

type RoutingSource = ControlMidiState["routingSources"][number];

interface TrackHeaderColumnProps {
  readonly tracks: readonly ArrangementLaneTrack[];
  readonly sharedRoutes: ReadonlyMap<string, readonly string[]>;
  readonly sources: readonly RoutingSource[];
  readonly midiError: string | null;
  readonly midiBusy: boolean;
  readonly onReloadMidi: () => void;
  readonly onSetMidiInput: (
    index: number,
    midiInput: NonNullable<ControlTrack["midiInput"]>,
  ) => Promise<boolean>;
}

export function TrackHeaderColumn({
  tracks,
  sharedRoutes,
  sources,
  midiError,
  midiBusy,
  onReloadMidi,
  onSetMidiInput,
}: TrackHeaderColumnProps): ReactElement {
  return (
    <div
      className="arrangement-headers"
      data-testid="arrangement-track-headers"
    >
      <div className="arrangement-corner" data-testid="arrangement-corner">
        <span className="arrangement-corner__title">Tracks</span>
        {midiError !== null ? (
          <span
            className="arrangement-corner__error"
            data-testid="arrangement-midi-error"
          >
            <span>MIDI list unavailable</span>
            <button
              type="button"
              className="arrangement-corner__retry"
              data-testid="arrangement-midi-retry"
              disabled={midiBusy}
              onClick={onReloadMidi}
            >
              Retry
            </button>
          </span>
        ) : (
          <span className="arrangement-corner__hint">MIDI In / channel</span>
        )}
      </div>

      {tracks.map((track) => (
        <TrackHeaderRow
          key={track.id}
          track={track}
          sources={sources}
          sharedWith={sharedRoutes.get(track.id) ?? []}
          onSetMidiInput={onSetMidiInput}
        />
      ))}
    </div>
  );
}
