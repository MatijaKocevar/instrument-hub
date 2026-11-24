import type { ReactElement } from "react";

import { clampPan, formatPan } from "./format";
import type { GridTrack } from "./trackModel";

export interface TrackChannelControlsProps {
  readonly track: GridTrack;
  readonly onPanChange?: (slot: number, pan: number) => void;
  readonly onMuteChange?: (slot: number, muted: boolean) => void;
  readonly onSoloChange?: (slot: number, solo: boolean) => void;
}

export function TrackChannelControls({
  track,
  onPanChange,
  onMuteChange,
  onSoloChange,
}: TrackChannelControlsProps): ReactElement {
  const inactive = !track.hasInstrument;
  const pan = clampPan(track.pan);
  const panLabel = formatPan(pan);

  return (
    <div
      className="track-grid__channel"
      role="group"
      aria-label={`Track ${String(track.index + 1)} channel`}
      data-testid="track-channel"
      data-track-index={track.index}
      data-slot={track.slot}
      data-pan={pan.toFixed(2)}
      data-muted={track.mute ? "true" : "false"}
      data-soloed={track.solo ? "true" : "false"}
    >
      <div className="track-grid__channel-head">
        <span className="track-grid__channel-label">Bal</span>
        <output
          className="track-grid__channel-value"
          data-testid="track-pan-value"
        >
          {panLabel}
        </output>
        <div className="track-grid__channel-toggles">
          <button
            className={`track-grid__channel-toggle${track.mute ? " track-grid__channel-toggle--on" : ""}`}
            type="button"
            title={`Mute track ${String(track.index + 1)}`}
            aria-label={`Mute track ${String(track.index + 1)}`}
            aria-pressed={track.mute}
            data-testid="track-mute"
            data-track-index={track.index}
            data-slot={track.slot}
            data-muted={track.mute ? "true" : "false"}
            disabled={inactive || onMuteChange === undefined}
            onClick={() => {
              onMuteChange?.(track.slot, !track.mute);
            }}
          >
            M
          </button>
          <button
            className={`track-grid__channel-toggle${track.solo ? " track-grid__channel-toggle--on" : ""}`}
            type="button"
            title={`Solo track ${String(track.index + 1)}`}
            aria-label={`Solo track ${String(track.index + 1)}`}
            aria-pressed={track.solo}
            data-testid="track-solo"
            data-track-index={track.index}
            data-slot={track.slot}
            data-soloed={track.solo ? "true" : "false"}
            disabled={inactive || onSoloChange === undefined}
            onClick={() => {
              onSoloChange?.(track.slot, !track.solo);
            }}
          >
            S
          </button>
        </div>
      </div>

      <input
        className="track-grid__pan"
        type="range"
        min={-1}
        max={1}
        step={0.01}
        value={pan}
        title={`Balance ${panLabel}`}
        aria-label={`Track ${String(track.index + 1)} balance`}
        aria-valuetext={panLabel}
        data-testid="track-pan"
        data-track-index={track.index}
        data-slot={track.slot}
        data-pan={pan.toFixed(2)}
        disabled={inactive || onPanChange === undefined}
        onChange={(event) => {
          onPanChange?.(track.slot, Number(event.currentTarget.value));
        }}
      />
    </div>
  );
}
