import type { ReactElement } from "react";

import type { EffectDragPayload } from "../utils/effect-drag";
import { PAN_SLIDER } from "../utils/control-styles";
import { clampPan, formatPan } from "../utils/format";
import { useEffectDropTarget } from "../hooks/use-effect-drop-target";
import { MasterVolumeFader } from "./master-volume-fader";

export interface MasterTrackProps {
  readonly gain: number;
  readonly balance: number;
  readonly selected?: boolean;
  readonly onSetGain: ((gain: number) => void) | undefined;
  readonly onSetBalance: ((balance: number) => void) | undefined;
  readonly onOpen: (() => void) | undefined;
  readonly onDropEffect?: (
    trackIndex: number,
    payload: EffectDragPayload,
  ) => void;
}

export function MasterTrack({
  gain,
  balance: rawBalance,
  selected = false,
  onSetGain,
  onSetBalance,
  onOpen,
  onDropEffect,
}: MasterTrackProps): ReactElement {
  const balance = clampPan(rawBalance);
  const balanceLabel = formatPan(balance);
  const dropRef = useEffectDropTarget<HTMLElement>((payload) => {
    onDropEffect?.(-1, payload);
  });

  return (
    <section
      className={`grid grid-cols-[minmax(0,1fr)] grid-rows-[auto_auto_minmax(0,1fr)] flex-[0_0_160px] w-[160px] min-w-[150px] min-h-[0] h-[100%] overflow-hidden [border:1px_solid_var(--ab-line)] rounded-[0] [background:var(--ab-row)] [transition:border-color_100ms_linear] max-[1100px]:flex-[0_0_150px] max-[1100px]:w-[150px] motion-reduce:[transition:none] track-grid__column master-track${selected ? " [border-color:var(--ab-orange)] [outline:1px_solid_var(--ab-orange)] -outline-offset-[1px] track-grid__column--selected" : ""} [&[data-effect-drop-over=true]]:[border-color:var(--ab-orange-bright)] [&[data-effect-drop-over=true]]:[outline:2px_solid_var(--ab-orange-bright)] [&[data-effect-drop-over=true]]:-outline-offset-[1px]`}
      ref={dropRef}
      data-effect-drop-target="true"
      aria-label="Master track"
      data-testid="master-track"
      data-gain={gain.toFixed(6)}
      data-selected={selected ? "true" : "false"}
    >
      <div
        className="relative z-[1] flex flex-col min-w-[0] min-h-[0] overflow-hidden [border-bottom:1px_solid_var(--ab-line)] [background:var(--ab-row)] text-left select-none grid__cell track-grid__cell track-grid__cell--track master-track__head"
        role="gridcell"
        data-testid="master-head"
        data-row={7}
        data-role="track"
      >
        <button
          className="flex flex-col flex-[1] w-full min-w-[0] min-h-[0] p-[0] [border:0] [background:transparent] text-left cursor-pointer [touch-action:manipulation] [-webkit-tap-highlight-color:transparent] [&:disabled]:cursor-default grid__cell-main track-grid__selector-button master-track__select"
          type="button"
          data-testid="master-select"
          data-help="Open the master device chain and inserts."
          title="Master · open inserts"
          aria-label="Open master inserts"
          disabled={onOpen === undefined}
          onClick={onOpen}
        >
          <span className="flex h-[22px] flex-none items-center gap-[4px] min-w-[0] px-[5px] [background:var(--ab-lime)] text-[var(--ab-deep)]">
            <span
              className="inline-block w-[6px] h-[6px] flex-none rounded-[1px] [border:1px_solid_rgb(0_0_0_/_45%)] [background:var(--ih-success)] track-grid__status"
              data-testid="master-status"
              data-status="ok"
              role="img"
              aria-label="Master status: ready"
              title="Ready"
            />
            <span className="flex-none [font-family:var(--ih-mono)] text-[9px] font-bold leading-none opacity-[0.72] grid__cell-slot">
              M
            </span>
            <span className="min-w-[0] overflow-hidden text-[11px] font-bold leading-none text-ellipsis whitespace-nowrap grid__cell-name">
              Master
            </span>
            <span
              className={`ml-auto flex-none text-[8px] font-bold uppercase tracking-[0.06em] track-grid__selector-state${selected ? " track-grid__selector-state--selected" : ""}`}
              data-testid="master-state"
              data-selected={selected ? "true" : "false"}
            >
              {selected ? "Sel" : "Out"}
            </span>
          </span>
          <span className="flex h-[20px] flex-none items-center justify-between gap-[4px] min-w-[0] px-[5px] text-[9px] leading-none track-grid__selector-sub">
            <span className="min-w-[0] overflow-hidden text-[var(--ab-muted)] text-ellipsis whitespace-nowrap track-grid__sub">
              Main out
            </span>
            <span className="flex-none text-[var(--ab-dim)]">Stereo</span>
          </span>
        </button>
      </div>

      <div
        className="flex flex-col flex-none [border-bottom:1px_solid_var(--ab-line)] [background:var(--ab-row)] track-grid__channel master-track__channel"
        role="group"
        aria-label="Master balance"
        data-testid="master-channel"
        data-balance={balance.toFixed(2)}
      >
        <div className="flex h-[24px] flex-none items-center justify-between gap-[4px] px-[5px] text-[9px] leading-none text-[var(--ab-dim)]">
          <span className="uppercase tracking-[0.06em]">In</span>
          <span className="min-w-[0] overflow-hidden text-[var(--ab-muted)] text-ellipsis whitespace-nowrap">
            All tracks
          </span>
        </div>
        <div className="flex h-[22px] flex-none items-center gap-[4px] [border-top:1px_solid_var(--ab-line)] px-[5px] track-grid__channel-pan">
          <span className="flex-none text-[9px] font-bold uppercase tracking-[0.06em] leading-none text-[var(--ab-muted)] track-grid__channel-label">
            Bal
          </span>
          <input
            className={PAN_SLIDER}
            type="range"
            min={-1}
            max={1}
            step={0.01}
            value={balance}
            title={`Master balance ${balanceLabel}`}
            aria-label="Master balance"
            aria-valuetext={balanceLabel}
            data-testid="master-balance-slider"
            data-balance={balance.toFixed(2)}
            data-help="Drag to set the master output balance."
            disabled={onSetBalance === undefined}
            onChange={(event) => {
              onSetBalance?.(Number(event.currentTarget.value));
            }}
          />
          <output
            className="w-[22px] flex-none text-right [font-family:var(--ih-mono)] text-[9px] font-medium [font-variant-numeric:tabular-nums] leading-none text-[var(--ab-text-bright)] track-grid__channel-value"
            data-testid="master-balance-value"
          >
            {balanceLabel}
          </output>
        </div>
        <div className="flex h-[20px] flex-none items-center justify-between gap-[4px] [border-top:1px_solid_var(--ab-line)] px-[5px] text-[9px] leading-none text-[var(--ab-dim)]">
          <span className="uppercase tracking-[0.06em]">Out</span>
          <span className="min-w-[0] overflow-hidden text-[var(--ab-muted)] text-ellipsis whitespace-nowrap">
            Speakers
          </span>
        </div>
      </div>

      <MasterVolumeFader gain={gain} onSetGain={onSetGain} />
    </section>
  );
}
