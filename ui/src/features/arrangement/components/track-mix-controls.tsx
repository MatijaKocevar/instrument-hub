import { memo } from "react";
import type { ReactElement } from "react";

import { formatPan, TRACK_MAX_GAIN } from "../../grid";
import { AbKnob } from "../../../ui";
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

const TOGGLE_BASE =
  "grid [place-items:center] w-[18px] h-[18px] min-h-[0] p-[0] border border-[var(--ab-line)] rounded-[1px] bg-[#3b3b3b] text-[var(--ab-text)] [font:inherit] text-[10px] font-bold leading-none cursor-pointer [touch-action:manipulation] hover:border-[var(--ab-line-soft)] hover:text-[var(--ab-text-bright)] disabled:cursor-not-allowed disabled:opacity-40 arrangement-mix-toggle";

const TOGGLE_ON =
  "!border-[#c57d1c] !bg-[var(--ab-orange)] !text-[#191919] hover:!border-[#c57d1c] hover:!text-[#191919] arrangement-mix-toggle--on";

const MIX_SLIDER =
  "min-w-[28px] flex-auto h-[14px] m-0 p-0 appearance-none bg-transparent cursor-pointer touch-manipulation disabled:cursor-not-allowed disabled:opacity-45 [&::-webkit-slider-runnable-track]:h-[2px] [&::-webkit-slider-runnable-track]:bg-[var(--ab-line)] [&::-webkit-slider-runnable-track]:border-0 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-[6px] [&::-webkit-slider-thumb]:h-[10px] [&::-webkit-slider-thumb]:-mt-[4px] [&::-webkit-slider-thumb]:bg-[#e6e6e6] [&::-webkit-slider-thumb]:border [&::-webkit-slider-thumb]:border-[var(--ab-line)] [&::-webkit-slider-thumb]:rounded-[1px] [&::-moz-range-track]:h-[2px] [&::-moz-range-track]:bg-[var(--ab-line)] [&::-moz-range-thumb]:w-[6px] [&::-moz-range-thumb]:h-[10px] [&::-moz-range-thumb]:bg-[#e6e6e6] [&::-moz-range-thumb]:border [&::-moz-range-thumb]:border-[var(--ab-line)] [&::-moz-range-thumb]:rounded-[1px] arrangement-track-mix__slider";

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
      className="flex flex-col gap-[1px] min-w-[0] arrangement-track-mix"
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
      <div className="flex h-[18px] flex-none items-center gap-[3px] min-w-[0]">
        <div
          className="inline-flex gap-[1px] flex-none arrangement-track-mix__toggles"
          role="group"
          aria-label={`Mix controls for ${track.name}`}
        >
          <button
            type="button"
            className={`${TOGGLE_BASE}${track.mute ? ` ${TOGGLE_ON}` : ""}`}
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
            data-help={
              track.mute
                ? "Unmute this track so it plays in the mix again."
                : "Mute this track in the mix without deleting its clips."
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
            className={`${TOGGLE_BASE}${track.solo ? ` ${TOGGLE_ON}` : ""}`}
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
            data-help={
              track.solo
                ? "Stop soloing this track and restore the full mix."
                : "Solo this track so only soloed tracks are heard."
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
          className={`${MIX_SLIDER} arrangement-track-mix__volume`}
          type="range"
          min={0}
          max={TRACK_MAX_GAIN}
          step={0.01}
          value={Math.min(track.gain, TRACK_MAX_GAIN)}
          aria-label={`Volume for ${track.name}`}
          aria-valuetext={dbText}
          title={`Volume ${dbText}`}
          data-help="Drag to set the track volume; double-click to reset to 0 dB."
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
          className="flex-none w-[34px] text-right text-[var(--ab-text)] [font-family:var(--ih-mono)] [font-variant-numeric:tabular-nums] text-[9px] leading-none whitespace-nowrap arrangement-track-mix__value"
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

      <div className="flex h-[22px] flex-none items-center gap-[3px] min-w-[0]">
        <AbKnob
          size="sm"
          layout="inline"
          label="Bal"
          value={track.pan}
          min={-1}
          max={1}
          step={0.01}
          display={panText}
          onChange={(next) => {
            onPanChange?.(track.slot, next);
          }}
          onReset={() => {
            onPanChange?.(track.slot, 0);
          }}
          disabled={onPanChange === undefined}
          testId="arrangement-track-balance"
          valueTestId="arrangement-track-pan-value"
          help={`Drag to balance ${track.name} left or right; double-click to centre it.`}
          className="min-w-0 flex-auto"
        />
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
