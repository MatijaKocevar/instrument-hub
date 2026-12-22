import type { CSSProperties, ReactElement } from "react";

import { formatPan, trackVolumePositionForGain } from "../grid";
import type { ArrangementLaneTrack } from "./arrangementTypes";

interface TrackMixControlsProps {
  readonly track: ArrangementLaneTrack;
  readonly onSetTrackMute: (slot: number, muted: boolean) => void;
  readonly onSetTrackSolo: (slot: number, solo: boolean) => void;
}

function gainLabel(track: ArrangementLaneTrack): string {
  return track.gain <= 0 ? "−∞ dB" : `${track.volumeDb.toFixed(1)} dB`;
}

export function TrackMixControls({
  track,
  onSetTrackMute,
  onSetTrackSolo,
}: TrackMixControlsProps): ReactElement {
  const dbText = gainLabel(track);
  const panText = formatPan(track.pan);
  const level = trackVolumePositionForGain(track.gain);

  return (
    <div
      className="arrangement-track-mix"
      data-testid="arrangement-track-mix"
      data-track-index={track.index}
      data-track-id={track.id}
      data-muted={track.mute ? "true" : "false"}
      data-soloed={track.solo ? "true" : "false"}
      data-audible={track.audible ? "true" : "false"}
      data-gain={track.gain.toFixed(6)}
      data-db={track.volumeDb.toFixed(1)}
      data-pan={track.pan.toFixed(2)}
      style={{ "--gain-level": `${String(level * 100)}%` } as CSSProperties}
    >
      <div
        className="arrangement-track-mix__toggles"
        role="group"
        aria-label={`Mix controls for ${track.name}`}
      >
        <button
          type="button"
          className={`arrangement-mix-toggle${track.mute ? " arrangement-mix-toggle--on" : ""}`}
          data-testid="arrangement-track-mute"
          data-track-index={track.index}
          data-track-id={track.id}
          data-muted={track.mute ? "true" : "false"}
          aria-label={`Mute ${track.name}`}
          aria-pressed={track.mute}
          title={
            track.empty
              ? "No instrument or audio source"
              : `Mute ${track.name} (${track.mute ? "on" : "off"})`
          }
          disabled={track.empty}
          onClick={() => {
            onSetTrackMute(track.slot, !track.mute);
          }}
        >
          M
        </button>
        <button
          type="button"
          className={`arrangement-mix-toggle arrangement-mix-toggle--solo${track.solo ? " arrangement-mix-toggle--on" : ""}`}
          data-testid="arrangement-track-solo"
          data-track-index={track.index}
          data-track-id={track.id}
          data-soloed={track.solo ? "true" : "false"}
          aria-label={`Solo ${track.name}`}
          aria-pressed={track.solo}
          title={
            track.empty
              ? "No instrument or audio source"
              : `Solo ${track.name} (${track.solo ? "on" : "off"})`
          }
          disabled={track.empty}
          onClick={() => {
            onSetTrackSolo(track.slot, !track.solo);
          }}
        >
          S
        </button>
      </div>
      <span
        className="arrangement-track-mix__gain"
        data-testid="arrangement-track-gain"
        data-track-index={track.index}
        data-track-id={track.id}
        data-gain={track.gain.toFixed(6)}
        data-db={track.volumeDb.toFixed(1)}
        data-pan={track.pan.toFixed(2)}
        title={`Volume ${dbText} · Balance ${panText} · edit in Grid`}
      >
        <span className="arrangement-track-mix__meter" aria-hidden="true">
          <span className="arrangement-track-mix__fill" />
        </span>
        <span className="arrangement-track-mix__value">{dbText}</span>
      </span>
    </div>
  );
}
