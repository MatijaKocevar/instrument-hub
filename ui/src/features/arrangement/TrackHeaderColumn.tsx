import type { ReactElement } from "react";

import type { ControlMidiState, ControlTrack } from "../../api/client";
import type {
  ArrangementEngineSummary,
  ArrangementLaneTrack,
} from "./arrangementTypes";
import type { RecordingPhase, RecordingTrackPreview } from "./recordingModel";
import { TrackHeaderRow } from "./TrackHeaderRow";

type RoutingSource = ControlMidiState["routingSources"][number];

interface TrackHeaderColumnProps {
  readonly tracks: readonly ArrangementLaneTrack[];
  readonly sharedRoutes: ReadonlyMap<string, readonly string[]>;
  readonly sources: readonly RoutingSource[];
  readonly engine: ArrangementEngineSummary;
  readonly phase: RecordingPhase;
  readonly ppq: number;
  readonly bpm: number;
  readonly previews: ReadonlyMap<string, RecordingTrackPreview>;
  readonly busyTrackIds: ReadonlySet<string>;
  readonly midiError: string | null;
  readonly midiBusy: boolean;
  readonly onReloadMidi: () => void;
  readonly onSetMidiInput: (
    index: number,
    midiInput: NonNullable<ControlTrack["midiInput"]>,
  ) => Promise<boolean>;
  readonly onRenameTrack: (index: number, name: string) => void;
  readonly onSetTrackMute: (slot: number, muted: boolean) => void;
  readonly onSetTrackSolo: (slot: number, solo: boolean) => void;
  readonly onPatchTrack: (
    trackId: string,
    patch: {
      armed?: boolean;
      recordMode?: "midi" | "audio";
      overdub?: boolean;
    },
  ) => void;
}

export function TrackHeaderColumn({
  tracks,
  sharedRoutes,
  sources,
  engine,
  phase,
  ppq,
  bpm,
  previews,
  busyTrackIds,
  midiError,
  midiBusy,
  onReloadMidi,
  onSetMidiInput,
  onRenameTrack,
  onSetTrackMute,
  onSetTrackSolo,
  onPatchTrack,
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
          <span className="arrangement-corner__hint">MIDI In · Arm · Mode</span>
        )}
      </div>

      {tracks.map((track) => (
        <TrackHeaderRow
          key={track.id}
          track={track}
          sources={sources}
          sharedWith={sharedRoutes.get(track.id) ?? []}
          engine={engine}
          phase={phase}
          ppq={ppq}
          bpm={bpm}
          preview={previews.get(track.id)}
          busy={busyTrackIds.has(track.id)}
          onSetMidiInput={onSetMidiInput}
          onRenameTrack={onRenameTrack}
          onSetTrackMute={onSetTrackMute}
          onSetTrackSolo={onSetTrackSolo}
          onPatchTrack={onPatchTrack}
        />
      ))}
    </div>
  );
}
