import type { CSSProperties, ReactElement } from "react";

import { InlineRenameInput, useInlineRename } from "../../rename";
import { EMPTY_COLOUR, trackColourForIndex } from "../utils/colours";
import { pad2 } from "../utils/format";
import type { GridTrack, TrackStatus } from "../utils/track-model";
import { TrackSelectButton } from "./track-select-button";

interface TrackSelectCellProps {
  readonly track: GridTrack;
  readonly onSelectTrack: ((index: number) => void) | undefined;
  readonly onRenameTrack: ((index: number, name: string) => void) | undefined;
}

const STATUS_LABELS: Record<TrackStatus, string> = {
  ok: "Ready",
  warming: "Warming",
  error: "Error",
  empty: "No instrument",
};

export function TrackSelectCell({
  track,
  onSelectTrack,
  onRenameTrack,
}: TrackSelectCellProps): ReactElement {
  const rename = useInlineRename(track.name, (name) => {
    onRenameTrack?.(track.index, name);
  });
  const selected = track.selected;
  const colour = trackColourForIndex(track.index);
  const empty = !track.hasInstrument;
  const statusLabel = STATUS_LABELS[track.status];
  const canRename = onRenameTrack !== undefined;

  return (
    <div
      className={`relative flex flex-col min-w-[44px] min-h-[68px] overflow-hidden [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-panel)] text-[inherit] text-left [touch-action:manipulation] [-webkit-tap-highlight-color:transparent] select-none [transition:border-color_80ms_linear,_background-color_80ms_linear] [&:hover]:[border-color:var(--ih-border-strong)] [&:active]:[background:var(--ih-panel-raised)] [&:focus-within]:[outline:2px_solid_var(--ih-accent)] [&:focus-within]:-outline-offset-[2px] pointer-coarse:min-h-[76px] motion-reduce:[transition:none] [.track-grid\\_\\_column_&]:min-h-[0] [.track-grid\\_\\_column_&]:[border:0] [.track-grid\\_\\_column_&]:rounded-[0] [.track-grid\\_\\_column_&]:[background:transparent] [.track-grid\\_\\_column_&:hover]:[border-color:transparent] [.track-grid\\_\\_column_&:active]:[background:transparent] [.track-grid\\_\\_column_.grid\\_\\_cell_+&:not(.track-grid\\_\\_cell--volume)]:[border-top:1px_solid_var(--ih-border)] [&.track-grid\\_\\_cell--track]:min-h-[72px] [&.track-grid\\_\\_cell--track]:overflow-hidden [&.track-grid\\_\\_cell--track]:[border-bottom:1px_solid_var(--ih-border)] [&.track-grid\\_\\_cell--fx]:[background:var(--ih-panel-deep)] [&.track-grid\\_\\_cell--fx]:[border-bottom:1px_solid_var(--ih-border)] [&.track-grid\\_\\_cell--fx:not(.track-grid\\_\\_cell--assigned)]:[background:var(--ih-fx-idle)] [&.track-grid\\_\\_cell--assigned]:[background:var(--ih-fx-assigned)] [&.track-grid\\_\\_cell--enabled]:[background:var(--ih-fx-enabled)] [&.track-grid\\_\\_fx-toggle--bypassed]:[background:var(--ih-warning-soft)] pointer-coarse:[&.track-grid\\_\\_cell--track]:min-h-[104px] [.stage\\_\\_mixer_&.track-grid\\_\\_cell--track]:min-h-[52px] grid__cell track-grid__cell track-grid__cell--track relative flex flex-col [background:var(--ih-panel)] [&::before]:absolute [&::before]:top-[0] [&::before]:right-[0] [&::before]:left-[0] [&::before]:z-[2] [&::before]:h-[3px] [&::before]:[background:var(--track-colour,_var(--ih-border-strong))] [&::before]:content-[''] [&::before]:pointer-events-none track-grid__selector${selected ? " [background:var(--ih-panel-raised)] track-grid__selector--selected" : ""}${!selected && empty ? " [background:var(--ih-inset)] track-grid__selector--empty" : ""}`}
      role="gridcell"
      data-testid="track-cell"
      data-track-index={track.index}
      data-track-id={track.id}
      data-row={7}
      data-role="track"
      data-slot={track.slot}
      data-selected={selected ? "true" : "false"}
      data-status={track.status}
      data-colour-index={track.colorIndex}
      style={
        {
          "--track-colour": empty ? EMPTY_COLOUR : colour,
        } as CSSProperties
      }
    >
      <span className="flex items-center gap-[var(--ih-space-1)] min-h-[14px] p-[5px_6px_0] pointer-coarse:min-h-[18px] pointer-coarse:gap-[6px] pointer-coarse:p-[8px_8px_0] [.stage\_\_mixer_&]:min-h-[12px] [.stage\_\_mixer_&]:p-[3px_6px_0] track-grid__selector-top">
        <span
          className="inline-block w-[6px] h-[6px] flex-none rounded-[999px] [background:var(--ih-dim)] [&[data-status=ok]]:[background:var(--ih-success)] [&[data-status=warming]]:[background:var(--ih-warning)] [&[data-status=warming]]:animate-[track-status-pulse_1.2s_linear_infinite] [&[data-status=error]]:[background:var(--ih-danger)] [&[data-status=empty]]:[background:var(--ih-dim)] motion-reduce:[&[data-status=warming]]:[transition:none] motion-reduce:[&[data-status=warming]]:animate-none track-grid__status"
          data-testid="track-status"
          data-status={track.status}
          role="img"
          aria-label={`Track status: ${statusLabel}`}
          title={statusLabel}
        />
        <span className="text-[var(--ih-dim)] [font-family:var(--ih-mono)] text-[11px] [font-variant-numeric:tabular-nums] tracking-[0.06em] pointer-coarse:[.track-grid\_\_selector-top_&]:text-[12px] grid__cell-slot">
          T{pad2(track.index + 1)}
        </span>
        <span
          className={`ml-[auto] p-[1px_4px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:transparent] text-[var(--ih-muted)] text-[10px] font-bold tracking-[0.06em] uppercase max-[1400px]:hidden pointer-coarse:p-[3px_7px] pointer-coarse:text-[11px] track-grid__selector-state${selected ? " [border-color:var(--ih-accent)] [background:var(--ih-accent-soft)] text-[var(--ih-accent-bright)] track-grid__selector-state--selected" : ""}`}
          data-testid="track-selection"
          data-selected={selected ? "true" : "false"}
        >
          {selected ? "Selected" : empty ? "Empty" : "Ready"}
        </span>
        {canRename ? (
          <button
            className="grid [place-items:center] w-[20px] h-[20px] flex-none p-[0] [border:0] rounded-[var(--ih-radius-sm)] [background:transparent] text-[var(--ih-muted)] text-[12px] leading-[1] cursor-pointer [&:hover]:[background:var(--ih-panel-hover)] [&:hover]:text-[var(--ih-text-bright)] pointer-coarse:w-[30px] pointer-coarse:h-[30px] pointer-coarse:text-[15px] track-grid__rename-button"
            type="button"
            data-testid="track-rename"
            data-track-index={track.index}
            title={`Rename ${track.name}`}
            aria-label={`Rename ${track.name}`}
            onClick={rename.start}
          >
            ✎
          </button>
        ) : null}
      </span>

      {rename.editing ? (
        <InlineRenameInput
          className="flex flex-[1] p-[4px_6px_6px] track-grid__rename"
          inputClassName="w-[100%] min-h-[30px] p-[2px_5px] [border:1px_solid_var(--ih-border-strong)] rounded-[var(--ih-radius-sm)] [background:var(--ih-inset)] text-[var(--ih-text-bright)] [font:inherit] text-[13px] [&:focus]:[border-color:var(--ih-accent)] [&:focus]:outline-none track-grid__rename-input"
          testId="track-rename-input"
          value={rename.draft}
          ariaLabel={`Track name for ${track.name}`}
          onValueChange={rename.setDraft}
          onSave={rename.save}
          onCancel={rename.cancel}
        />
      ) : (
        <TrackSelectButton
          track={track}
          onSelectTrack={onSelectTrack}
          {...(canRename ? { onStartRename: rename.start } : {})}
        />
      )}
    </div>
  );
}
