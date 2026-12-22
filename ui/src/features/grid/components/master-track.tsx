import type { ReactElement } from "react";

import { clampPan, formatPan } from "../utils/format";
import { MasterFxToggle, type MasterFxEntry } from "./master-fx-toggle";
import { MasterVolumeFader } from "./master-volume-fader";

export interface MasterTrackProps {
  readonly gain: number;
  readonly balance: number;
  readonly fx: readonly MasterFxEntry[];
  readonly selected?: boolean;
  readonly onSetGain: ((gain: number) => void) | undefined;
  readonly onSetBalance: ((balance: number) => void) | undefined;
  readonly onToggleFx: ((index: number, bypassed: boolean) => void) | undefined;
  readonly onOpen: (() => void) | undefined;
}

export function MasterTrack({
  gain,
  balance: rawBalance,
  fx,
  selected = false,
  onSetGain,
  onSetBalance,
  onToggleFx,
  onOpen,
}: MasterTrackProps): ReactElement {
  const balance = clampPan(rawBalance);
  const balanceLabel = formatPan(balance);
  const fxAt = (hot: number): MasterFxEntry | undefined =>
    fx.find((entry) => entry.index === hot);

  return (
    <section
      className={`[&.master-track]:flex-[0_0_168px] [&.master-track]:w-[168px] [&.master-track]:min-h-[0] max-[1100px]:[&.master-track]:basis-[150px] max-[1100px]:[&.master-track]:w-[150px] max-[900px]:[&.master-track]:basis-[132px] max-[900px]:[&.master-track]:w-[132px] grid grid-rows-[minmax(72px,_auto)_minmax(48px,_auto)_minmax(48px,_auto)_minmax(40px,_auto)_minmax(0,_1fr)] min-w-[0] min-h-[0] h-[100%] overflow-hidden [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] [background:var(--ih-panel-gradient)] shadow-[var(--ih-shadow)] [transition:border-color_100ms_linear] max-[900px]:[scroll-snap-align:start] pointer-coarse:grid-rows-[minmax(104px,_auto)_minmax(52px,_auto)_minmax(52px,_auto)_minmax(44px,_auto)_minmax(0,_1fr)] motion-reduce:[transition:none] motion-reduce:animate-none [.stage\\_\\_mixer_&]:grid-rows-[minmax(52px,_auto)_minmax(38px,_auto)_minmax(38px,_auto)_minmax(40px,_auto)_minmax(0,_1fr)] track-grid__column master-track${selected ? " [border-color:var(--ih-accent)] [outline:1px_solid_var(--ih-accent)] -outline-offset-[2px] track-grid__column--selected" : ""}`}
      aria-label="Master track"
      data-testid="master-track"
      data-gain={gain.toFixed(6)}
      data-selected={selected ? "true" : "false"}
    >
      <div
        className="relative flex flex-col min-w-[44px] min-h-[68px] overflow-hidden [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-panel)] text-[inherit] text-left [touch-action:manipulation] [-webkit-tap-highlight-color:transparent] select-none [transition:border-color_80ms_linear,_background-color_80ms_linear] [&:hover]:[border-color:var(--ih-border-strong)] [&:active]:[background:var(--ih-panel-raised)] [&:focus-within]:[outline:2px_solid_var(--ih-accent)] [&:focus-within]:-outline-offset-[2px] pointer-coarse:min-h-[76px] motion-reduce:[transition:none] [.track-grid\_\_column_&]:min-h-[0] [.track-grid\_\_column_&]:[border:0] [.track-grid\_\_column_&]:rounded-[0] [.track-grid\_\_column_&]:[background:transparent] [.track-grid\_\_column_&:hover]:[border-color:transparent] [.track-grid\_\_column_&:active]:[background:transparent] [.track-grid\_\_column_.grid\_\_cell_+&:not(.track-grid\_\_cell--volume)]:[border-top:1px_solid_var(--ih-border)] [&.track-grid\_\_cell--track]:min-h-[72px] [&.track-grid\_\_cell--track]:overflow-hidden [&.track-grid\_\_cell--track]:[border-bottom:1px_solid_var(--ih-border)] [&.track-grid\_\_cell--fx]:[background:var(--ih-panel-deep)] [&.track-grid\_\_cell--fx]:[border-bottom:1px_solid_var(--ih-border)] [&.track-grid\_\_cell--fx:not(.track-grid\_\_cell--assigned)]:[background:var(--ih-fx-idle)] [&.track-grid\_\_cell--assigned]:[background:var(--ih-fx-assigned)] [&.track-grid\_\_cell--enabled]:[background:var(--ih-fx-enabled)] [&.track-grid\_\_fx-toggle--bypassed]:[background:var(--ih-warning-soft)] pointer-coarse:[&.track-grid\_\_cell--track]:min-h-[104px] [.stage\_\_mixer_&.track-grid\_\_cell--track]:min-h-[52px] grid__cell track-grid__cell track-grid__cell--track relative flex flex-col [background:var(--ih-panel)] [&::before]:absolute [&::before]:top-[0] [&::before]:right-[0] [&::before]:left-[0] [&::before]:z-[2] [&::before]:h-[3px] [&::before]:[background:var(--ih-accent)] [&::before]:content-[''] [&::before]:pointer-events-none master-track__head"
        role="gridcell"
        data-testid="master-head"
        data-row={7}
        data-role="track"
      >
        <span className="flex items-center gap-[var(--ih-space-1)] min-h-[14px] p-[5px_6px_0] pointer-coarse:min-h-[18px] pointer-coarse:gap-[6px] pointer-coarse:p-[8px_8px_0] [.stage\_\_mixer_&]:min-h-[12px] [.stage\_\_mixer_&]:p-[3px_6px_0] track-grid__selector-top">
          <span
            className="inline-block w-[6px] h-[6px] flex-none rounded-[999px] [background:var(--ih-dim)] [&[data-status=ok]]:[background:var(--ih-success)] [&[data-status=warming]]:[background:var(--ih-warning)] [&[data-status=warming]]:animate-[track-status-pulse_1.2s_linear_infinite] [&[data-status=error]]:[background:var(--ih-danger)] [&[data-status=empty]]:[background:var(--ih-dim)] motion-reduce:[&[data-status=warming]]:[transition:none] motion-reduce:[&[data-status=warming]]:animate-none track-grid__status"
            data-testid="master-status"
            data-status="ok"
            role="img"
            aria-label="Master status: ready"
            title="Ready"
          />
          <span className="text-[var(--ih-dim)] [font-family:var(--ih-mono)] text-[11px] [font-variant-numeric:tabular-nums] tracking-[0.06em] pointer-coarse:[.track-grid\_\_selector-top_&]:text-[12px] grid__cell-slot">
            M
          </span>
          <span
            className={`ml-[auto] p-[1px_4px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:transparent] text-[var(--ih-muted)] text-[10px] font-bold tracking-[0.06em] uppercase max-[1400px]:hidden pointer-coarse:p-[3px_7px] pointer-coarse:text-[11px] track-grid__selector-state${selected ? " [border-color:var(--ih-accent)] [background:var(--ih-accent-soft)] text-[var(--ih-accent-bright)] track-grid__selector-state--selected" : ""}`}
            data-testid="master-state"
            data-selected={selected ? "true" : "false"}
          >
            {selected ? "Selected" : "Ready"}
          </span>
        </span>

        <button
          className="flex flex-[1] flex-col justify-between gap-[var(--ih-space-1)] min-h-[68px] p-[6px_8px] [border:0] [background:transparent] text-[inherit] [font:inherit] text-left cursor-pointer [touch-action:manipulation] [-webkit-tap-highlight-color:transparent] pointer-coarse:min-h-[76px] pointer-coarse:p-[7px_9px] [.track-grid\_\_column_&]:min-h-[0] [.track-grid\_\_cell--fx:not(.track-grid\_\_cell--assigned)_&]:cursor-default grid__cell-main flex-[1] min-h-[0] gap-[1px] p-[4px_8px_6px] pointer-coarse:p-[6px_10px_10px] [.stage\_\_mixer_&]:gap-[0] [.stage\_\_mixer_&]:p-[1px_7px_4px] track-grid__selector-button master-track__select"
          type="button"
          data-testid="master-select"
          title="Master · open inserts"
          aria-label="Open master inserts"
          disabled={onOpen === undefined}
          onClick={onOpen}
        >
          <span className="overflow-hidden pr-[var(--ih-space-2)] text-[var(--ih-text-bright)] text-[13px] font-semibold leading-[1.2] text-ellipsis whitespace-nowrap pointer-coarse:text-[14px] [.track-grid\_\_selector-button_&]:text-[14px] [.track-grid\_\_selector-button_&]:font-semibold [.track-grid\_\_selector-button_&]:tracking-[0] [.track-grid\_\_selector--empty_&]:text-[var(--ih-muted)] [.track-grid\_\_fx-button_&]:overflow-hidden [.track-grid\_\_fx-button_&]:text-[12px] [.track-grid\_\_fx-button_&]:font-medium [.track-grid\_\_fx-button_&]:leading-[1.15] [.track-grid\_\_fx-button_&]:text-ellipsis [.track-grid\_\_fx-button_&]:whitespace-nowrap [.grid\_\_cell.track-grid\_\_cell--inactive_&]:text-[var(--ih-dim)] pointer-coarse:[.track-grid\_\_selector-button_&]:text-[17px] pointer-coarse:[.track-grid\_\_selector-button_&]:leading-[1.25] [@media((max-width:_900px)_and_(pointer:_coarse))]:[.track-grid\_\_selector-button_&]:text-[16px] [.stage\_\_mixer_.track-grid\_\_selector-button_&]:text-[13px] [.stage\_\_mixer_.track-grid\_\_selector-button_&]:leading-[1.15] [.stage\_\_mixer_.track-grid\_\_fx-button_&]:text-[10px] [.stage\_\_mixer_.track-grid\_\_fx-button_&]:leading-[1.1] grid__cell-name">
            Master
          </span>
          <span className="[.track-grid\_\_selector--selected_&]:text-[var(--ih-accent-bright)] overflow-hidden text-[var(--ih-muted)] text-[11px] leading-[1.1] text-ellipsis whitespace-nowrap pointer-coarse:text-[13px] pointer-coarse:leading-[1.2] [.stage\_\_mixer_&]:text-[10px] [.stage\_\_mixer_&]:leading-[1.1] track-grid__sub">
            Main out
          </span>
        </button>
      </div>

      <MasterFxToggle
        hot={0}
        entry={fxAt(0)}
        onToggleBypass={onToggleFx}
        onOpen={onOpen}
      />

      <MasterFxToggle
        hot={1}
        entry={fxAt(1)}
        onToggleBypass={onToggleFx}
        onOpen={onOpen}
      />

      <div
        className="flex flex-col gap-[2px] p-[4px_6px] [border-top:1px_solid_var(--ih-border)] [background:var(--ih-panel-deep)] track-grid__channel master-track__channel"
        role="group"
        aria-label="Master balance"
        data-testid="master-channel"
        data-balance={balance.toFixed(2)}
      >
        <div className="flex items-center gap-[4px] min-w-[0] text-[var(--ih-muted)] text-[9px] font-bold tracking-[0.08em] leading-[1] uppercase track-grid__channel-head">
          <span className="max-[1100px]:[.stage\_\_mixer_&]:hidden track-grid__channel-label">
            Bal
          </span>
          <output
            className="min-w-[0] text-[var(--ih-text-bright)] [font-family:var(--ih-mono)] text-[9px] font-medium [font-variant-numeric:tabular-nums] tracking-[0] normal-case max-[1400px]:[.stage\_\_mixer_&]:hidden track-grid__channel-value"
            data-testid="master-balance-value"
          >
            {balanceLabel}
          </output>
        </div>
        <input
          className="w-[100%] h-[12px] m-[0] [accent-color:var(--ih-accent)] [touch-action:manipulation] track-grid__pan"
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
          disabled={onSetBalance === undefined}
          onChange={(event) => {
            onSetBalance?.(Number(event.currentTarget.value));
          }}
        />
      </div>

      <MasterVolumeFader gain={gain} onSetGain={onSetGain} />
    </section>
  );
}
