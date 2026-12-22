import type { ReactElement } from "react";

import { clampPan, formatPan } from "../utils/format";
import type { GridTrack } from "../utils/track-model";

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
      className="flex flex-col gap-[2px] p-[4px_6px] [border-top:1px_solid_var(--ih-border)] [background:var(--ih-panel-deep)] track-grid__channel"
      role="group"
      aria-label={`Track ${String(track.index + 1)} channel`}
      data-testid="track-channel"
      data-track-index={track.index}
      data-slot={track.slot}
      data-pan={pan.toFixed(2)}
      data-muted={track.mute ? "true" : "false"}
      data-soloed={track.solo ? "true" : "false"}
    >
      <div className="flex items-center gap-[4px] min-w-[0] text-[var(--ih-muted)] text-[9px] font-bold tracking-[0.08em] leading-[1] uppercase track-grid__channel-head">
        <span className="max-[1100px]:[.stage\_\_mixer_&]:hidden track-grid__channel-label">
          Bal
        </span>
        <output
          className="min-w-[0] text-[var(--ih-text-bright)] [font-family:var(--ih-mono)] text-[9px] font-medium [font-variant-numeric:tabular-nums] tracking-[0] normal-case max-[1400px]:[.stage\_\_mixer_&]:hidden track-grid__channel-value"
          data-testid="track-pan-value"
        >
          {panLabel}
        </output>
        <div className="flex gap-[2px] ml-[auto] track-grid__channel-toggles">
          <button
            className={`grid [place-items:center] w-[20px] h-[18px] min-h-[0] p-[0] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-panel-raised)] text-[var(--ih-text)] [font:inherit] text-[9px] font-bold leading-[1] cursor-pointer [touch-action:manipulation] [&:hover:not(:disabled)]:[border-color:var(--ih-border-strong)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:disabled]:opacity-[0.4] [&:disabled]:cursor-default track-grid__channel-toggle${track.mute ? " [border-color:var(--ih-accent)] [background:var(--ih-accent)] text-[var(--ih-on-accent)] track-grid__channel-toggle--on" : ""}`}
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
            className={`grid [place-items:center] w-[20px] h-[18px] min-h-[0] p-[0] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-panel-raised)] text-[var(--ih-text)] [font:inherit] text-[9px] font-bold leading-[1] cursor-pointer [touch-action:manipulation] [&:hover:not(:disabled)]:[border-color:var(--ih-border-strong)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:disabled]:opacity-[0.4] [&:disabled]:cursor-default track-grid__channel-toggle${track.solo ? " [border-color:var(--ih-accent)] [background:var(--ih-accent)] text-[var(--ih-on-accent)] track-grid__channel-toggle--on" : ""}`}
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
        className="w-[100%] h-[12px] m-[0] [accent-color:var(--ih-accent)] [touch-action:manipulation] track-grid__pan"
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
        onDoubleClick={() => {
          if (!inactive && onPanChange !== undefined)
            onPanChange(track.slot, 0);
        }}
        onChange={(event) => {
          onPanChange?.(track.slot, Number(event.currentTarget.value));
        }}
      />
    </div>
  );
}
