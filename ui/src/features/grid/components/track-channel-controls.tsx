import type { ReactElement } from "react";

import { TOGGLE_BASE } from "../utils/control-styles";
import { AbKnob } from "../../../ui";
import { clampPan, formatPan, pad2 } from "../utils/format";
import type { GridTrack } from "../utils/track-model";

export interface TrackChannelControlsProps {
  readonly track: GridTrack;
  readonly onPanChange?: (slot: number, pan: number) => void;
  readonly onMuteChange?: (slot: number, muted: boolean) => void;
  readonly onSoloChange?: (slot: number, solo: boolean) => void;
  readonly onArmTrack?: (index: number) => void;
}

export function TrackChannelControls({
  track,
  onPanChange,
  onMuteChange,
  onSoloChange,
  onArmTrack,
}: TrackChannelControlsProps): ReactElement {
  const inactive = !track.hasInstrument;
  const pan = clampPan(track.pan);
  const panLabel = formatPan(pan);
  const active = track.armed;

  return (
    <div
      className="flex flex-col flex-none [border-bottom:1px_solid_var(--ab-line)] [background:var(--ab-row)] track-grid__channel"
      role="group"
      aria-label={`Track ${String(track.index + 1)} channel`}
      data-testid="track-channel"
      data-track-index={track.index}
      data-slot={track.slot}
      data-pan={pan.toFixed(2)}
      data-muted={track.mute ? "true" : "false"}
      data-soloed={track.solo ? "true" : "false"}
    >
      <div className="flex h-[24px] flex-none items-center gap-[3px] px-[5px] track-grid__channel-head">
        <button
          className={`${TOGGLE_BASE}${track.mute ? " [border-color:var(--ab-orange)] [background:var(--ab-orange)] text-[var(--ih-on-accent)] track-grid__channel-toggle--on" : ""}`}
          type="button"
          title={`Mute track ${String(track.index + 1)}`}
          aria-label={`Mute track ${String(track.index + 1)}`}
          aria-pressed={track.mute}
          data-testid="track-mute"
          data-track-index={track.index}
          data-slot={track.slot}
          data-muted={track.mute ? "true" : "false"}
          data-help={
            track.mute
              ? `Unmute ${track.name}.`
              : `Mute ${track.name} in the mix.`
          }
          disabled={inactive || onMuteChange === undefined}
          onClick={() => {
            onMuteChange?.(track.slot, !track.mute);
          }}
        >
          M
        </button>
        <button
          className={`${TOGGLE_BASE}${track.solo ? " [border-color:var(--ab-orange)] [background:var(--ab-orange)] text-[var(--ih-on-accent)] track-grid__channel-toggle--on" : ""}`}
          type="button"
          title={`Solo track ${String(track.index + 1)}`}
          aria-label={`Solo track ${String(track.index + 1)}`}
          aria-pressed={track.solo}
          data-testid="track-solo"
          data-track-index={track.index}
          data-slot={track.slot}
          data-soloed={track.solo ? "true" : "false"}
          data-help={
            track.solo
              ? `Stop soloing ${track.name}.`
              : `Solo ${track.name} in the mix.`
          }
          disabled={inactive || onSoloChange === undefined}
          onClick={() => {
            onSoloChange?.(track.slot, !track.solo);
          }}
        >
          S
        </button>
        <button
          className={`${TOGGLE_BASE}${active ? " [border-color:var(--ab-red)] [background:var(--ab-red)] text-[var(--ih-on-danger)] track-grid__channel-toggle--on" : ""}`}
          type="button"
          title={`Arm track ${String(track.index + 1)}`}
          aria-label={`Arm track ${String(track.index + 1)}`}
          aria-pressed={active}
          data-testid="track-arm"
          data-track-index={track.index}
          data-slot={track.slot}
          data-armed={active ? "true" : "false"}
          data-help={`Select and arm ${track.name} for performance.`}
          disabled={inactive || onArmTrack === undefined}
          onClick={() => {
            onArmTrack?.(track.index);
          }}
        >
          ●
        </button>
        <span className="ml-auto [font-family:var(--ih-mono)] text-[9px] leading-none text-[var(--ab-dim)] track-grid__channel-label">
          {pad2(track.slot + 1)}
        </span>
      </div>

      <div className="flex h-[32px] flex-none items-center gap-[4px] border-t border-[var(--ab-line)] px-[5px] track-grid__channel-pan">
        <AbKnob
          size="sm"
          layout="inline"
          label="Pan"
          value={pan}
          min={-1}
          max={1}
          step={0.01}
          display={panLabel}
          onChange={(next) => {
            onPanChange?.(track.slot, next);
          }}
          onReset={() => {
            onPanChange?.(track.slot, 0);
          }}
          disabled={inactive || onPanChange === undefined}
          testId="track-pan"
          valueTestId="track-pan-value"
          help={`Drag vertically to set ${track.name}'s stereo balance. Double-click to centre it.`}
          className="!min-h-[30px] w-full"
        />
      </div>

      <div className="flex h-[20px] flex-none items-center justify-between gap-[4px] [border-top:1px_solid_var(--ab-line)] px-[5px] text-[9px] leading-none text-[var(--ab-dim)] track-grid__routing">
        <span className="uppercase tracking-[0.06em]">Slot</span>
        <span className="min-w-[0] overflow-hidden text-[var(--ab-muted)] text-ellipsis whitespace-nowrap">
          {pad2(track.slot + 1)} → Main
        </span>
      </div>
    </div>
  );
}
