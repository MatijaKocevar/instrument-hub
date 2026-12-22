import type { ReactElement } from "react";

import type { GridTrack } from "../utils/track-model";

export interface TrackSelectButtonProps {
  readonly track: GridTrack;
  readonly onSelectTrack: ((index: number) => void) | undefined;
  readonly onStartRename?: () => void;
}

export function TrackSelectButton({
  track,
  onSelectTrack,
  onStartRename,
}: TrackSelectButtonProps): ReactElement {
  const empty = !track.hasInstrument;
  const instrument =
    empty || track.instrument.name.length === 0
      ? "No instrument"
      : track.instrument.name;

  return (
    <button
      className="flex flex-[1] flex-col justify-between gap-[var(--ih-space-1)] min-h-[68px] p-[6px_8px] [border:0] [background:transparent] text-[inherit] [font:inherit] text-left cursor-pointer [touch-action:manipulation] [-webkit-tap-highlight-color:transparent] pointer-coarse:min-h-[76px] pointer-coarse:p-[7px_9px] [.track-grid\_\_column_&]:min-h-[0] [.track-grid\_\_cell--fx:not(.track-grid\_\_cell--assigned)_&]:cursor-default grid__cell-main flex-[1] min-h-[0] gap-[1px] p-[4px_8px_6px] pointer-coarse:p-[6px_10px_10px] [.stage\_\_mixer_&]:gap-[0] [.stage\_\_mixer_&]:p-[1px_7px_4px] track-grid__selector-button"
      type="button"
      data-testid="track-select"
      data-track-index={track.index}
      data-slot={track.slot}
      aria-pressed={track.selected}
      title={track.name}
      onClick={
        onSelectTrack === undefined
          ? undefined
          : () => {
              onSelectTrack(track.index);
            }
      }
    >
      <span
        className={`overflow-hidden pr-[var(--ih-space-2)] text-[var(--ih-text-bright)] text-[13px] font-semibold leading-[1.2] text-ellipsis whitespace-nowrap pointer-coarse:text-[14px] [.track-grid\\_\\_selector-button_&]:text-[14px] [.track-grid\\_\\_selector-button_&]:font-semibold [.track-grid\\_\\_selector-button_&]:tracking-[0] [.track-grid\\_\\_selector--empty_&]:text-[var(--ih-muted)] [.track-grid\\_\\_fx-button_&]:overflow-hidden [.track-grid\\_\\_fx-button_&]:text-[12px] [.track-grid\\_\\_fx-button_&]:font-medium [.track-grid\\_\\_fx-button_&]:leading-[1.15] [.track-grid\\_\\_fx-button_&]:text-ellipsis [.track-grid\\_\\_fx-button_&]:whitespace-nowrap [.grid\\_\\_cell.track-grid\\_\\_cell--inactive_&]:text-[var(--ih-dim)] pointer-coarse:[.track-grid\\_\\_selector-button_&]:text-[17px] pointer-coarse:[.track-grid\\_\\_selector-button_&]:leading-[1.25] [@media((max-width:_900px)_and_(pointer:_coarse))]:[.track-grid\\_\\_selector-button_&]:text-[16px] [.stage\\_\\_mixer_.track-grid\\_\\_selector-button_&]:text-[13px] [.stage\\_\\_mixer_.track-grid\\_\\_selector-button_&]:leading-[1.15] [.stage\\_\\_mixer_.track-grid\\_\\_fx-button_&]:text-[10px] [.stage\\_\\_mixer_.track-grid\\_\\_fx-button_&]:leading-[1.1] grid__cell-name${onStartRename === undefined ? "" : " [.track-grid\\_\\_selector-button_&]:cursor-text [.track-grid\\_\\_selector-button_&]:select-none grid__cell-name--editable"}`}
        data-testid="track-name"
        title={
          onStartRename === undefined
            ? track.name
            : `${track.name} · double-click to rename`
        }
        onDoubleClick={
          onStartRename === undefined
            ? undefined
            : (event) => {
                event.preventDefault();
                event.stopPropagation();
                onStartRename();
              }
        }
      >
        {track.name}
      </span>
      <span
        className="[.track-grid\_\_selector--selected_&]:text-[var(--ih-accent-bright)] overflow-hidden text-[var(--ih-muted)] text-[11px] leading-[1.1] text-ellipsis whitespace-nowrap pointer-coarse:text-[13px] pointer-coarse:leading-[1.2] [.stage\_\_mixer_&]:text-[10px] [.stage\_\_mixer_&]:leading-[1.1] track-grid__sub"
        data-testid="track-instrument"
        data-instrument-kind={track.instrument.kind}
      >
        {instrument}
      </span>
    </button>
  );
}
