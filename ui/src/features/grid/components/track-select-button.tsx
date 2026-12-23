import type { ReactElement } from "react";

import { pad2 } from "../utils/format";
import type { GridTrack, TrackStatus } from "../utils/track-model";

export interface TrackSelectButtonProps {
  readonly track: GridTrack;
  readonly onSelectTrack: ((index: number) => void) | undefined;
  readonly onStartRename?: () => void;
}

export const STATUS_LABELS: Record<TrackStatus, string> = {
  ok: "Ready",
  warming: "Warming",
  error: "Error",
  empty: "No instrument",
};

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
  const statusLabel = STATUS_LABELS[track.status];

  return (
    <button
      className="relative z-[1] flex flex-[1] flex-col min-w-[0] min-h-[0] p-[0] [border:0] [background:transparent] text-left cursor-pointer [touch-action:manipulation] [-webkit-tap-highlight-color:transparent] [&:disabled]:cursor-default grid__cell-main track-grid__selector-button"
      type="button"
      data-testid="track-select"
      data-track-index={track.index}
      data-slot={track.slot}
      data-help={
        onStartRename === undefined
          ? `Select ${track.name} and show its device chain below.`
          : `Select ${track.name} and show its device chain below. Double-click to rename it.`
      }
      aria-pressed={track.selected}
      aria-label={`Select ${track.name}`}
      title={track.name}
      onClick={
        onSelectTrack === undefined
          ? undefined
          : () => {
              onSelectTrack(track.index);
            }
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
      <span className="flex h-[22px] flex-none items-center gap-[4px] min-w-[0] pr-[20px] pl-[5px] [background:var(--track-colour)] text-[var(--track-text-colour)] track-grid__selector-head">
        <span
          className="inline-block w-[6px] h-[6px] flex-none rounded-[1px] [border:1px_solid_rgb(0_0_0_/_45%)] [background:var(--ih-success)] [&[data-status=warming]]:[background:var(--ih-warning)] [&[data-status=warming]]:animate-[track-status-pulse_1.2s_linear_infinite] [&[data-status=error]]:[background:var(--ih-danger)] [&[data-status=empty]]:[background:var(--ih-dim)] motion-reduce:[&[data-status=warming]]:animate-none track-grid__status"
          data-testid="track-status"
          data-status={track.status}
          role="img"
          aria-label={`Track status: ${statusLabel}`}
          title={statusLabel}
        />
        <span className="flex-none [font-family:var(--ih-mono)] text-[9px] font-bold leading-none opacity-[0.72] grid__cell-slot">
          T{pad2(track.index + 1)}
        </span>
        <span
          className="min-w-[0] overflow-hidden text-[11px] font-bold leading-none text-ellipsis whitespace-nowrap grid__cell-name"
          data-testid="track-name"
          title={
            onStartRename === undefined
              ? track.name
              : `${track.name} · double-click to rename`
          }
        >
          {track.name}
        </span>
      </span>
      <span className="flex h-[20px] flex-none items-center justify-between gap-[4px] min-w-[0] px-[5px] text-[9px] leading-none track-grid__selector-sub">
        <span
          className="min-w-[0] overflow-hidden text-[var(--ab-muted)] text-ellipsis whitespace-nowrap track-grid__sub"
          data-testid="track-instrument"
          data-instrument-kind={track.instrument.kind}
        >
          {instrument}
        </span>
        <span
          className={`flex-none text-[8px] font-bold uppercase tracking-[0.06em] text-[var(--ab-dim)] track-grid__selector-state${track.selected ? " text-[var(--ab-orange)] track-grid__selector-state--selected" : ""}`}
          data-testid="track-selection"
          data-selected={track.selected ? "true" : "false"}
        >
          {track.selected ? "Sel" : empty ? "Empty" : "Ready"}
        </span>
      </span>
    </button>
  );
}
