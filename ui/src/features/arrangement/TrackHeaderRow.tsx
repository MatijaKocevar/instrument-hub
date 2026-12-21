import type { CSSProperties, ReactElement } from "react";

import type { ControlMidiState, ControlTrack } from "../../api/client";
import type { ArrangementLaneTrack } from "./arrangementTypes";
import { MidiActivityIndicator } from "./MidiActivityIndicator";
import { MidiRouteSelect } from "./MidiRouteSelect";

type RoutingSource = ControlMidiState["routingSources"][number];

interface TrackHeaderRowProps {
  readonly track: ArrangementLaneTrack;
  readonly sources: readonly RoutingSource[];
  readonly sharedWith: readonly string[];
  readonly onSetMidiInput: (
    index: number,
    midiInput: NonNullable<ControlTrack["midiInput"]>,
  ) => Promise<boolean>;
}

export function TrackHeaderRow({
  track,
  sources,
  sharedWith,
  onSetMidiInput,
}: TrackHeaderRowProps): ReactElement {
  const engineState = track.engineError
    ? "error"
    : track.engineWarming
      ? "warming"
      : track.engineReady
        ? "ready"
        : "idle";

  return (
    <div
      className="arrangement-track-header"
      data-testid="arrangement-track-header"
      data-track-index={track.index}
      data-track-id={track.id}
      data-colour={track.colour}
      data-engine-state={engineState}
      style={{ "--track-colour": track.colour } as CSSProperties}
    >
      <div className="arrangement-track-header__top">
        <span className="arrangement-track-header__stripe" aria-hidden="true" />
        <span className="arrangement-track-header__identity">
          <span
            className="arrangement-track-header__name"
            data-testid="arrangement-track-name"
            title={track.name}
          >
            {track.name}
          </span>
          <span className="arrangement-track-header__meta">
            T{String(track.index + 1).padStart(2, "0")} ·{" "}
            {track.empty ? "Empty" : track.instrumentName}
          </span>
        </span>
        <MidiActivityIndicator activity={track.midiActivity} />
      </div>

      <div className="arrangement-track-header__controls">
        <MidiRouteSelect
          trackIndex={track.index}
          value={track.midiInput}
          sources={sources}
          onCommit={(value) => {
            void onSetMidiInput(track.index, value);
          }}
        />
        <button
          className="arrangement-arm"
          type="button"
          data-testid="arrangement-arm-placeholder"
          data-track-index={track.index}
          disabled
          title="Arming arrives with the recording controls"
          aria-label={`Arm ${track.name} (available soon)`}
        >
          Arm
        </button>
      </div>

      {sharedWith.length > 0 ? (
        <span
          className="arrangement-shared"
          data-testid="arrangement-shared-route"
          data-track-index={track.index}
          title={`Shared route with ${sharedWith.join(", ")}`}
        >
          {sharedWith.length === 1
            ? `Shared with ${sharedWith[0] ?? "another track"}`
            : `Shared route · ${String(sharedWith.length)} tracks`}
        </span>
      ) : null}

      {engineState === "error" ? (
        <span
          className="arrangement-track-header__error"
          title={track.engineError}
        >
          {track.engineError || "Instrument error"}
        </span>
      ) : null}
    </div>
  );
}
