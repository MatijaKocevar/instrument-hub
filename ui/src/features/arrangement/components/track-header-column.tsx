import type { ReactElement } from "react";

import type { ControlMidiState, ControlTrack } from "../../../api/client";
import type {
  ArrangementEngineSummary,
  ArrangementLaneTrack,
} from "../types/arrangement-types";
import type {
  RecordingPhase,
  RecordingTrackPreview,
} from "../utils/recording-model";
import { TrackHeaderRow } from "./track-header-row";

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
      className="flex flex-col min-w-[0] [border-right:1px_solid_var(--ih-border)] [background:var(--ih-panel)] max-[640px]:sticky max-[640px]:top-[0] max-[640px]:z-[8] max-[640px]:flex-none max-[640px]:flex-row max-[640px]:w-[100%] max-[640px]:max-w-[100%] max-[640px]:overflow-x-auto max-[640px]:overflow-y-hidden max-[640px]:[border-right:0] max-[640px]:[border-bottom:1px_solid_var(--ih-border)] max-[640px]:[scrollbar-width:thin] arrangement-headers"
      data-testid="arrangement-track-headers"
    >
      <div
        className="flex items-center justify-between gap-[6px] h-[var(--arrangement-ruler-height)] flex-[0_0_var(--arrangement-ruler-height)] p-[0_9px] [border-bottom:1px_solid_var(--ih-border)] [background:var(--ih-panel)] overflow-hidden max-[640px]:hidden arrangement-corner"
        data-testid="arrangement-corner"
      >
        <span className="text-[var(--ih-muted)] text-[10px] font-bold tracking-[0.1em] uppercase whitespace-nowrap arrangement-corner__title">
          Tracks
        </span>
        {midiError !== null ? (
          <span
            className="inline-flex items-center gap-[4px] min-w-[0] text-[var(--ih-danger-text)] text-[9px] whitespace-nowrap arrangement-corner__error"
            data-testid="arrangement-midi-error"
          >
            <span>MIDI list unavailable</span>
            <button
              type="button"
              className="p-[1px_5px] [border:1px_solid_var(--ih-border-strong)] rounded-[3px] [background:var(--ih-panel-raised)] text-[var(--ih-text)] [font:inherit] text-[9px] cursor-pointer arrangement-corner__retry"
              data-testid="arrangement-midi-retry"
              disabled={midiBusy}
              onClick={onReloadMidi}
            >
              Retry
            </button>
          </span>
        ) : (
          <span className="text-[var(--ih-dim)] text-[10px] whitespace-nowrap overflow-hidden text-ellipsis max-[900px]:hidden arrangement-corner__hint">
            MIDI In · Arm · Mode
          </span>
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
