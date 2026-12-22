import { memo } from "react";
import type { ReactElement } from "react";

import { formatPan, TRACK_MAX_GAIN } from "../../grid";
import type { ArrangementLaneTrack } from "../types/arrangement-types";
import { ArrangementTrackMeter } from "./arrangement-track-meter";
import { sameMixTrack } from "./prop-equality";

interface TrackMixControlsProps {
  readonly track: ArrangementLaneTrack;
  readonly onSetTrackMute: (slot: number, muted: boolean) => void;
  readonly onSetTrackSolo: (slot: number, solo: boolean) => void;
  readonly onSetTrackVolume?: (index: number, gain: number) => void;
  readonly onPanChange?: (slot: number, pan: number) => void;
}

function gainLabel(track: ArrangementLaneTrack): string {
  return track.gain <= 0 ? "−∞ dB" : `${track.volumeDb.toFixed(1)} dB`;
}

function TrackMixControlsComponent({
  track,
  onSetTrackMute,
  onSetTrackSolo,
  onSetTrackVolume,
  onPanChange,
}: TrackMixControlsProps): ReactElement {
  const dbText = gainLabel(track);
  const panText = formatPan(track.pan);

  return (
    <div
      className="flex flex-col gap-[2px] min-w-[0] arrangement-track-mix"
      data-testid="arrangement-track-mix"
      data-track-index={track.index}
      data-track-id={track.id}
      data-muted={track.mute ? "true" : "false"}
      data-soloed={track.solo ? "true" : "false"}
      data-audible={track.audible ? "true" : "false"}
      data-gain={track.gain.toFixed(6)}
      data-db={track.volumeDb.toFixed(1)}
      data-pan={track.pan.toFixed(2)}
    >
      <div className="flex items-center gap-[4px] min-w-[0]">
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

        <input
          className="min-w-[36px] flex-auto h-[14px] m-[0] [accent-color:var(--ih-accent)] cursor-pointer [touch-action:manipulation] arrangement-track-mix__volume"
          type="range"
          min={0}
          max={TRACK_MAX_GAIN}
          step={0.01}
          value={Math.min(track.gain, TRACK_MAX_GAIN)}
          aria-label={`Volume for ${track.name}`}
          aria-valuetext={dbText}
          title={`Volume ${dbText}`}
          data-testid="arrangement-track-volume"
          data-track-index={track.index}
          data-gain={track.gain.toFixed(6)}
          disabled={onSetTrackVolume === undefined}
          onDoubleClick={() => {
            onSetTrackVolume?.(track.index, 1);
          }}
          onChange={(event) => {
            onSetTrackVolume?.(track.index, Number(event.currentTarget.value));
          }}
        />

        <span
          className="flex-none w-[38px] text-right text-[var(--ih-text)] [font-family:var(--ih-mono)] [font-variant-numeric:tabular-nums] text-[9px] whitespace-nowrap arrangement-track-mix__value"
          data-testid="arrangement-track-gain"
          data-track-index={track.index}
          data-track-id={track.id}
          data-gain={track.gain.toFixed(6)}
          data-db={track.volumeDb.toFixed(1)}
          data-pan={track.pan.toFixed(2)}
          title={`Volume ${dbText} · Balance ${panText}`}
        >
          {dbText}
        </span>
      </div>

      <div className="flex items-center gap-[4px] min-w-[0]">
        <span className="flex-none w-[19px] text-[8px] font-bold uppercase tracking-[0.04em] text-[var(--ih-dim)] arrangement-track-mix__pan-label">
          Bal
        </span>
        <input
          className="min-w-[0] flex-auto h-[12px] m-[0] [accent-color:var(--ih-accent)] cursor-pointer [touch-action:manipulation] arrangement-track-mix__pan"
          type="range"
          min={-1}
          max={1}
          step={0.01}
          value={track.pan}
          aria-label={`Balance for ${track.name}`}
          aria-valuetext={panText}
          title={`Balance ${panText}`}
          data-testid="arrangement-track-balance"
          data-track-index={track.index}
          data-slot={track.slot}
          data-pan={track.pan.toFixed(2)}
          disabled={onPanChange === undefined}
          onDoubleClick={() => {
            onPanChange?.(track.slot, 0);
          }}
          onChange={(event) => {
            onPanChange?.(track.slot, Number(event.currentTarget.value));
          }}
        />
        <span
          className="flex-none w-[26px] text-right text-[var(--ih-muted)] [font-family:var(--ih-mono)] [font-variant-numeric:tabular-nums] text-[9px] whitespace-nowrap arrangement-track-mix__pan-value"
          data-testid="arrangement-track-pan-value"
        >
          {panText}
        </span>
      </div>

      <ArrangementTrackMeter slot={track.slot} />
    </div>
  );
}

function areTrackMixControlsPropsEqual(
  previous: TrackMixControlsProps,
  next: TrackMixControlsProps,
): boolean {
  return (
    sameMixTrack(previous.track, next.track) &&
    previous.onSetTrackMute === next.onSetTrackMute &&
    previous.onSetTrackSolo === next.onSetTrackSolo &&
    previous.onSetTrackVolume === next.onSetTrackVolume &&
    previous.onPanChange === next.onPanChange
  );
}

export const TrackMixControls = memo(
  TrackMixControlsComponent,
  areTrackMixControlsPropsEqual,
);
