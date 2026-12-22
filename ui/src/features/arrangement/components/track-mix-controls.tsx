import type { CSSProperties, ReactElement } from "react";

import { formatPan, trackVolumePositionForGain } from "../../grid";
import type { ArrangementLaneTrack } from "../types/arrangement-types";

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
      className="flex items-center gap-[5px] min-w-[0] h-[20px] arrangement-track-mix"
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
        className="inline-flex gap-[2px] flex-none arrangement-track-mix__toggles"
        role="group"
        aria-label={`Mix controls for ${track.name}`}
      >
        <button
          type="button"
          className={`grid [place-items:center] w-[19px] h-[18px] min-h-[0] p-[0] [border:1px_solid_var(--ih-border)] rounded-[3px] [background:var(--ih-panel-raised)] text-[var(--ih-text)] [font:inherit] text-[9px] font-bold leading-[1] cursor-pointer [touch-action:manipulation] [&:hover:not(:disabled)]:[border-color:var(--ih-border-strong)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:disabled]:cursor-not-allowed [&:disabled]:opacity-[0.4] arrangement-mix-toggle${track.mute ? " [border-color:var(--ih-accent)] [background:var(--ih-accent)] text-[var(--ih-on-accent)] arrangement-mix-toggle--on" : ""}`}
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
          className={`grid [place-items:center] w-[19px] h-[18px] min-h-[0] p-[0] [border:1px_solid_var(--ih-border)] rounded-[3px] [background:var(--ih-panel-raised)] text-[var(--ih-text)] [font:inherit] text-[9px] font-bold leading-[1] cursor-pointer [touch-action:manipulation] [&:hover:not(:disabled)]:[border-color:var(--ih-border-strong)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:disabled]:cursor-not-allowed [&:disabled]:opacity-[0.4] arrangement-mix-toggle [&.arrangement-mix-toggle--on]:[border-color:var(--ih-warning)] [&.arrangement-mix-toggle--on]:[background:var(--ih-warning-soft)] [&.arrangement-mix-toggle--on]:text-[var(--ih-warning-text)] arrangement-mix-toggle--solo${track.solo ? " [border-color:var(--ih-accent)] [background:var(--ih-accent)] text-[var(--ih-on-accent)] arrangement-mix-toggle--on" : ""}`}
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
        className="flex items-center gap-[5px] flex-auto min-w-[0] text-[var(--ih-muted)] [font-family:var(--ih-mono)] text-[9px] [font-variant-numeric:tabular-nums] whitespace-nowrap arrangement-track-mix__gain"
        data-testid="arrangement-track-gain"
        data-track-index={track.index}
        data-track-id={track.id}
        data-gain={track.gain.toFixed(6)}
        data-db={track.volumeDb.toFixed(1)}
        data-pan={track.pan.toFixed(2)}
        title={`Volume ${dbText} · Balance ${panText} · edit in Grid`}
      >
        <span
          className="relative block flex-auto min-w-[18px] h-[5px] overflow-hidden rounded-[999px] [background:var(--ih-inset)] shadow-[inset_0_0_0_1px_var(--ih-border)] arrangement-track-mix__meter"
          aria-hidden="true"
        >
          <span className="block w-[var(--gain-level,_0%)] h-[100%] rounded-[inherit] [background:var(--ih-accent)] arrangement-track-mix__fill" />
        </span>
        <span className="flex-none text-[var(--ih-text)] arrangement-track-mix__value">
          {dbText}
        </span>
      </span>
    </div>
  );
}
