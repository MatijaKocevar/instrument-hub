import type { ReactElement } from "react";

import type { ControlMidiState, ControlTrack } from "../../../api/client";
import type {
  ArrangementEngineSummary,
  ArrangementLaneTrack,
  TrackRecordMode,
} from "../types/arrangement-types";
import { MidiRouteSelect } from "./midi-route-select";
import { TrackArmButton } from "./track-arm-button";
import { TrackRecordOptions } from "./track-record-options";
import {
  trackRecordingDisabledReason,
  type RecordingPhase,
  type RecordingTrackPreview,
} from "../utils/recording-model";

type RoutingSource = ControlMidiState["routingSources"][number];

interface ArrangementTrackControlsProps {
  readonly track: ArrangementLaneTrack;
  readonly sharedWith: readonly string[];
  readonly sources: readonly RoutingSource[];
  readonly engine: ArrangementEngineSummary;
  readonly phase: RecordingPhase;
  readonly ppq: number;
  readonly bpm: number;
  readonly preview: RecordingTrackPreview | undefined;
  readonly busy: boolean;
  readonly onSetMidiInput: (
    index: number,
    midiInput: NonNullable<ControlTrack["midiInput"]>,
  ) => Promise<boolean>;
  readonly onPatchTrack: (
    trackId: string,
    patch: {
      armed?: boolean;
      recordMode?: TrackRecordMode;
      overdub?: boolean;
    },
  ) => void;
}

export function ArrangementTrackControls({
  track,
  sharedWith,
  sources,
  engine,
  phase,
  ppq,
  bpm,
  preview,
  busy,
  onSetMidiInput,
  onPatchTrack,
}: ArrangementTrackControlsProps): ReactElement {
  const disabledReason = trackRecordingDisabledReason(track, engine, phase);

  return (
    <div
      className="flex flex-col gap-[4px] min-w-[0] pt-[4px] [border-top:1px_solid_var(--ih-border)] arrangement-track-controls"
      data-testid="arrangement-track-controls"
      data-track-index={track.index}
      data-track-id={track.id}
    >
      <div className="flex items-center gap-[4px] min-w-[0]">
        <MidiRouteSelect
          trackIndex={track.index}
          trackName={track.name}
          value={track.midiInput}
          sources={sources}
          onCommit={(value) => {
            void onSetMidiInput(track.index, value);
          }}
        />
        <TrackArmButton
          trackIndex={track.index}
          trackId={track.id}
          trackName={track.name}
          armed={track.armed}
          busy={busy}
          disabledReason={disabledReason}
          onToggle={() => {
            onPatchTrack(track.id, { armed: !track.armed });
          }}
        />
      </div>

      <TrackRecordOptions
        track={track}
        disabledReason={disabledReason}
        busy={busy}
        phase={phase}
        ppq={ppq}
        bpm={bpm}
        preview={preview}
        onPatch={(patch) => {
          onPatchTrack(track.id, patch);
        }}
      />

      {sharedWith.length > 0 ? (
        <span
          className="flex-auto min-w-[0] overflow-hidden text-[#e2bf74] text-[9px] leading-[1.1] text-ellipsis whitespace-nowrap arrangement-shared"
          data-testid="arrangement-shared-route"
          data-track-index={track.index}
          title={`Shared route with ${sharedWith.join(", ")}`}
        >
          {sharedWith.length === 1
            ? `Shared with ${sharedWith[0] ?? "another track"}`
            : `Shared route · ${String(sharedWith.length)} tracks`}
        </span>
      ) : null}
    </div>
  );
}
