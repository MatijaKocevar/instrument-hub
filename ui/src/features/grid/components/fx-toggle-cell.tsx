import type { ReactElement } from "react";

export interface FxToggleCellProps {
  readonly hot: number;
  readonly trackIndex?: number;
  readonly name: string;
  readonly assigned: boolean;
  readonly bypassed: boolean;
  readonly inactive: boolean;
  readonly disabled: boolean;
  readonly label: string;
  readonly inactiveLabel: string;
  readonly inactiveHint: string;
  readonly unassignedHint: string;
  readonly testIdPrefix: string;
  readonly onPress: (() => void) | undefined;
}

export function FxToggleCell({
  hot,
  trackIndex,
  name,
  assigned,
  bypassed,
  inactive,
  disabled,
  label,
  inactiveLabel,
  inactiveHint,
  unassignedHint,
  testIdPrefix,
  onPress,
}: FxToggleCellProps): ReactElement {
  const enabled = assigned && !inactive && !bypassed;
  const display = inactive ? inactiveLabel : assigned ? name : "Unassigned";

  return (
    <div
      className={`relative flex flex-col min-w-[44px] min-h-[68px] overflow-hidden [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-panel)] text-[inherit] text-left [touch-action:manipulation] [-webkit-tap-highlight-color:transparent] select-none [transition:border-color_80ms_linear,_background-color_80ms_linear] [&:hover]:[border-color:var(--ih-border-strong)] [&:active]:[background:var(--ih-panel-raised)] [&:focus-within]:[outline:2px_solid_var(--ih-accent)] [&:focus-within]:-outline-offset-[2px] pointer-coarse:min-h-[76px] motion-reduce:[transition:none] [.track-grid\\_\\_column_&]:min-h-[0] [.track-grid\\_\\_column_&]:[border:0] [.track-grid\\_\\_column_&]:rounded-[0] [.track-grid\\_\\_column_&]:[background:transparent] [.track-grid\\_\\_column_&:hover]:[border-color:transparent] [.track-grid\\_\\_column_&:active]:[background:transparent] [.track-grid\\_\\_column_.grid\\_\\_cell_+&:not(.track-grid\\_\\_cell--volume)]:[border-top:1px_solid_var(--ih-border)] [&.track-grid\\_\\_cell--track]:min-h-[72px] [&.track-grid\\_\\_cell--track]:overflow-hidden [&.track-grid\\_\\_cell--track]:[border-bottom:1px_solid_var(--ih-border)] [&.track-grid\\_\\_cell--fx]:[background:var(--ih-panel-deep)] [&.track-grid\\_\\_cell--fx]:[border-bottom:1px_solid_var(--ih-border)] [&.track-grid\\_\\_cell--fx:not(.track-grid\\_\\_cell--assigned)]:[background:var(--ih-fx-idle)] [&.track-grid\\_\\_cell--assigned]:[background:var(--ih-fx-assigned)] [&.track-grid\\_\\_cell--enabled]:[background:var(--ih-fx-enabled)] [&.track-grid\\_\\_fx-toggle--bypassed]:[background:var(--ih-warning-soft)] pointer-coarse:[&.track-grid\\_\\_cell--track]:min-h-[104px] [.stage\\_\\_mixer_&.track-grid\\_\\_cell--track]:min-h-[52px] grid__cell track-grid__cell track-grid__cell--fx track-grid__fx-toggle${inactive ? " track-grid__cell--inactive" : ""}${assigned ? " track-grid__cell--assigned" : " track-grid__fx-toggle--unassigned"}${enabled ? " track-grid__cell--enabled" : ""}${assigned && !enabled ? " track-grid__fx-toggle--bypassed" : ""}`}
      role="gridcell"
      data-testid={`${testIdPrefix}-cell`}
      data-track-index={trackIndex}
      data-row={hot === 0 ? 6 : 5}
      data-role="fx"
      data-hot={hot}
      data-assigned={assigned ? "true" : "false"}
      data-bypassed={bypassed ? "true" : "false"}
      data-name={name}
    >
      <button
        className="flex flex-[1] flex-col justify-between gap-[var(--ih-space-1)] min-h-[68px] p-[6px_8px] [border:0] [background:transparent] text-[inherit] [font:inherit] text-left cursor-pointer [touch-action:manipulation] [-webkit-tap-highlight-color:transparent] pointer-coarse:min-h-[76px] pointer-coarse:p-[7px_9px] [.track-grid\_\_column_&]:min-h-[0] [.track-grid\_\_cell--fx:not(.track-grid\_\_cell--assigned)_&]:cursor-default grid__cell-main gap-[1px] p-[4px_6px] [.track-grid\_\_fx-toggle--unassigned_&]:opacity-[0.42] [&:disabled]:cursor-default [.stage\_\_mixer_&]:gap-[0] [.stage\_\_mixer_&]:p-[2px_6px] track-grid__fx-button"
        type="button"
        data-testid={`${testIdPrefix}-hot-fx`}
        data-track-index={trackIndex}
        data-hot={hot}
        data-assigned={assigned ? "true" : "false"}
        data-bypassed={bypassed ? "true" : "false"}
        aria-pressed={enabled}
        aria-label={`${label}: ${display}`}
        disabled={disabled}
        onClick={onPress}
      >
        <span className="flex items-center justify-between gap-[var(--ih-space-1)] track-grid__fx-head">
          <span className="text-[var(--ih-dim)] [font-family:var(--ih-mono)] text-[11px] [font-variant-numeric:tabular-nums] tracking-[0.06em] pointer-coarse:[.track-grid\_\_selector-top_&]:text-[12px] grid__cell-slot">
            FX {String(hot + 1)}
          </span>
          <span
            className={`inline-flex flex-none items-center justify-start w-[26px] h-[14px] p-[2px] [border:1px_solid_var(--ih-border)] rounded-[999px] [background:var(--ih-inset)] [transition:background-color_80ms_linear,_border-color_80ms_linear] motion-reduce:[transition:none] motion-reduce:animate-none track-grid__switch${enabled ? " [border-color:var(--ih-success)] [background:var(--ih-success-soft)] track-grid__switch--on" : ""}${assigned ? "" : " opacity-[0.35] track-grid__switch--empty"}${assigned && !enabled ? " [border-color:var(--ih-warning)] [background:var(--ih-warning-soft)] track-grid__switch--bypass" : ""}`}
            data-testid={`${testIdPrefix}-fx-switch`}
            data-on={enabled ? "true" : "false"}
            data-assigned={assigned ? "true" : "false"}
            aria-hidden="true"
          >
            <span className="w-[8px] h-[8px] rounded-[999px] [background:var(--ih-muted)] [transition:background-color_80ms_linear,_transform_80ms_linear] [.track-grid\_\_switch--on_&]:[background:var(--ih-success)] [.track-grid\_\_switch--on_&]:[transform:translateX(12px)] [.track-grid\_\_switch--bypass_&]:[background:var(--ih-warning)] motion-reduce:[transition:none] motion-reduce:animate-none track-grid__switch-thumb" />
          </span>
        </span>
        <span className="overflow-hidden pr-[var(--ih-space-2)] text-[var(--ih-text-bright)] text-[13px] font-semibold leading-[1.2] text-ellipsis whitespace-nowrap pointer-coarse:text-[14px] [.track-grid\_\_selector-button_&]:text-[14px] [.track-grid\_\_selector-button_&]:font-semibold [.track-grid\_\_selector-button_&]:tracking-[0] [.track-grid\_\_selector--empty_&]:text-[var(--ih-muted)] [.track-grid\_\_fx-button_&]:overflow-hidden [.track-grid\_\_fx-button_&]:text-[12px] [.track-grid\_\_fx-button_&]:font-medium [.track-grid\_\_fx-button_&]:leading-[1.15] [.track-grid\_\_fx-button_&]:text-ellipsis [.track-grid\_\_fx-button_&]:whitespace-nowrap [.grid\_\_cell.track-grid\_\_cell--inactive_&]:text-[var(--ih-dim)] pointer-coarse:[.track-grid\_\_selector-button_&]:text-[17px] pointer-coarse:[.track-grid\_\_selector-button_&]:leading-[1.25] [@media((max-width:_900px)_and_(pointer:_coarse))]:[.track-grid\_\_selector-button_&]:text-[16px] [.stage\_\_mixer_.track-grid\_\_selector-button_&]:text-[13px] [.stage\_\_mixer_.track-grid\_\_selector-button_&]:leading-[1.15] [.stage\_\_mixer_.track-grid\_\_fx-button_&]:text-[10px] [.stage\_\_mixer_.track-grid\_\_fx-button_&]:leading-[1.1] grid__cell-name">
          {display}
        </span>
        <span
          className="[.track-grid\_\_selector--selected_&]:text-[var(--ih-accent-bright)] overflow-hidden text-[var(--ih-muted)] text-[11px] leading-[1.1] text-ellipsis whitespace-nowrap pointer-coarse:text-[13px] pointer-coarse:leading-[1.2] [.stage\_\_mixer_&]:text-[10px] [.stage\_\_mixer_&]:leading-[1.1] track-grid__sub text-[10px] font-bold tracking-[0.07em] uppercase [&[data-state=on]]:text-[var(--ih-success)] [&[data-state=bypass]]:text-[var(--ih-warning)] [&[data-state=unassigned]]:text-[var(--ih-dim)] [&[data-state=inactive]]:text-[var(--ih-dim)] [.stage\_\_mixer_&]:hidden track-grid__fx-state"
          data-testid={`${testIdPrefix}-fx-state`}
          data-state={
            inactive
              ? "inactive"
              : assigned
                ? enabled
                  ? "on"
                  : "bypass"
                : "unassigned"
          }
        >
          {inactive
            ? inactiveHint
            : assigned
              ? enabled
                ? "On"
                : "Bypassed"
              : unassignedHint}
        </span>
      </button>
    </div>
  );
}
