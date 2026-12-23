import type { CSSProperties, ReactElement } from "react";

import { InlineRenameInput, useInlineRename } from "../../rename";
import {
  EMPTY_COLOUR,
  headerTextColour,
  trackColourForIndex,
} from "../utils/colours";
import { pad2 } from "../utils/format";
import type { GridTrack } from "../utils/track-model";
import { STATUS_LABELS, TrackSelectButton } from "./track-select-button";

interface TrackSelectCellProps {
  readonly track: GridTrack;
  readonly onSelectTrack: ((index: number) => void) | undefined;
  readonly onRenameTrack: ((index: number, name: string) => void) | undefined;
}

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
  const bandColour = empty ? EMPTY_COLOUR : colour;

  return (
    <div
      className={`relative z-[1] flex flex-col min-w-[0] min-h-[0] overflow-hidden [border-bottom:1px_solid_var(--ab-line)] [background:var(--ab-row)] text-left [touch-action:manipulation] [-webkit-tap-highlight-color:transparent] select-none [&:focus-within]:[outline:1px_solid_var(--ab-orange)] [&:focus-within]:-outline-offset-[1px] grid__cell track-grid__cell track-grid__cell--track track-grid__selector${selected ? " track-grid__selector--selected" : ""}${!selected && empty ? " track-grid__selector--empty" : ""}`}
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
          "--track-colour": bandColour,
          "--track-text-colour": headerTextColour(bandColour),
        } as CSSProperties
      }
    >
      {rename.editing ? (
        <>
          <span className="flex h-[22px] flex-none items-center gap-[4px] min-w-[0] px-[5px] [background:var(--track-colour)] text-[var(--track-text-colour)]">
            <span
              className="inline-block w-[6px] h-[6px] flex-none rounded-[1px] [border:1px_solid_rgb(0_0_0_/_45%)] [background:var(--ih-success)] [&[data-status=warming]]:[background:var(--ih-warning)] [&[data-status=error]]:[background:var(--ih-danger)] [&[data-status=empty]]:[background:var(--ih-dim)] track-grid__status"
              data-testid="track-status"
              data-status={track.status}
              role="img"
              aria-label={`Track status: ${statusLabel}`}
              title={statusLabel}
            />
            <span className="flex-none [font-family:var(--ih-mono)] text-[9px] font-bold leading-none opacity-[0.72]">
              T{pad2(track.index + 1)}
            </span>
            <span className="min-w-[0] overflow-hidden text-[11px] font-bold leading-none text-ellipsis whitespace-nowrap">
              {track.name}
            </span>
          </span>
          <InlineRenameInput
            className="flex flex-none px-[5px] py-[3px]"
            inputClassName="w-[100%] h-[20px] min-w-[0] px-[4px] [border:1px_solid_var(--ab-line-soft)] rounded-[0] [background:var(--ab-deep)] text-[var(--ab-text-bright)] [font:inherit] text-[11px] outline-none focus:[border-color:var(--ab-orange)] track-grid__rename-input"
            testId="track-rename-input"
            value={rename.draft}
            ariaLabel={`Track name for ${track.name}`}
            onValueChange={rename.setDraft}
            onSave={rename.save}
            onCancel={rename.cancel}
          />
        </>
      ) : (
        <TrackSelectButton
          track={track}
          onSelectTrack={onSelectTrack}
          {...(canRename ? { onStartRename: rename.start } : {})}
        />
      )}

      {canRename && !rename.editing ? (
        <button
          className="absolute top-[2px] right-[2px] z-[4] grid [place-items:center] w-[18px] h-[18px] p-[0] [border:0] [background:transparent] text-[var(--track-text-colour)] text-[10px] leading-none cursor-pointer opacity-[0.75] [&:hover]:opacity-[1] [&:hover]:[background:rgb(0_0_0_/_18%)] track-grid__rename-button"
          type="button"
          data-testid="track-rename"
          data-track-index={track.index}
          data-help={`Rename ${track.name}.`}
          title={`Rename ${track.name}`}
          aria-label={`Rename ${track.name}`}
          onClick={rename.start}
        >
          ✎
        </button>
      ) : null}
    </div>
  );
}
