import type { ReactElement } from "react";

import {
  DEFAULT_ZOOM,
  barTicksFor,
  clampSnapTicks,
  type TimeSignature,
} from "../../utils/timeline-model";
import type { TimelineViewportModel } from "../../hooks/use-timeline-viewport";

interface TransportViewControlsProps {
  readonly viewport: TimelineViewportModel;
  readonly ppq: number;
  readonly timeSignature: TimeSignature;
  readonly snapEnabled: boolean;
  readonly snapTicks: number;
  readonly followEnabled: boolean;
  readonly shortcutsOpen: boolean;
  readonly onSetSnapEnabled: (enabled: boolean) => void;
  readonly onSetFollowEnabled: (enabled: boolean) => void;
  readonly onSetSnapTicks: (snapTicks: number) => void;
  readonly onToggleShortcuts: () => void;
}

interface SnapOption {
  readonly label: string;
  readonly ticks: number;
}

export function TransportViewControls({
  viewport,
  ppq,
  timeSignature,
  snapEnabled,
  snapTicks,
  followEnabled,
  shortcutsOpen,
  onSetSnapEnabled,
  onSetFollowEnabled,
  onSetSnapTicks,
  onToggleShortcuts,
}: TransportViewControlsProps): ReactElement {
  const percent = Math.round((viewport.pixelsPerQuarter / DEFAULT_ZOOM) * 100);
  const safeSnapTicks = clampSnapTicks(snapTicks);
  const options: SnapOption[] = [
    {
      label: "Bar",
      ticks: clampSnapTicks(barTicksFor(ppq, timeSignature)),
    },
    { label: "Beat", ticks: clampSnapTicks(ppq) },
    { label: "1/8", ticks: clampSnapTicks(ppq / 2) },
    { label: "1/16", ticks: clampSnapTicks(ppq / 4) },
  ];
  const known = options.some((option) => option.ticks === safeSnapTicks);
  const selectOptions = known
    ? options
    : [
        ...options,
        { label: `${String(safeSnapTicks)} ticks`, ticks: safeSnapTicks },
      ];

  return (
    <div
      className="inline-flex items-center gap-[5px] min-w-[0] flex-wrap justify-end ml-[auto] max-[1100px]:ml-[0] max-[1100px]:justify-start max-[900px]:w-[100%] max-[640px]:flex-none max-[640px]:flex-nowrap max-[640px]:w-[auto] max-[640px]:ml-[0] arrangement-view"
      role="group"
      aria-label="Timeline view controls"
    >
      <button
        type="button"
        className={`inline-flex items-center justify-center gap-[4px] min-w-[30px] min-h-[28px] p-[2px_7px] [border:1px_solid_transparent] rounded-[4px] [background:transparent] text-[var(--ih-text)] [font:inherit] text-[12px] font-semibold leading-[1] cursor-pointer [&:hover:not(:disabled)]:[border-color:var(--ih-border-strong)] [&:hover:not(:disabled)]:[background:var(--ih-panel-hover)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:outline-offset-[1px] [&:disabled]:opacity-[0.38] [&:disabled]:cursor-default transport-button p-[2px_8px] text-[11px] font-medium transport-button--text${followEnabled ? " [border-color:var(--ih-accent)] [background:var(--ih-accent-soft)] text-[var(--ih-accent-bright)] transport-button--active" : ""}`}
        data-testid="arrangement-follow-toggle"
        aria-label="Toggle follow playhead"
        aria-pressed={followEnabled}
        title="Follow playhead during playback (F)"
        onClick={() => {
          onSetFollowEnabled(!followEnabled);
        }}
      >
        <span aria-hidden="true">⇥</span>
        <span>Follow</span>
      </button>
      <div
        className="inline-flex items-center gap-[4px] min-w-[0] p-[2px_4px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-inset)] arrangement-snap"
        role="group"
        aria-label="Snap"
      >
        <button
          type="button"
          className={`inline-flex items-center justify-center gap-[4px] min-w-[30px] min-h-[28px] p-[2px_7px] [border:1px_solid_transparent] rounded-[4px] [background:transparent] text-[var(--ih-text)] [font:inherit] text-[12px] font-semibold leading-[1] cursor-pointer [&:hover:not(:disabled)]:[border-color:var(--ih-border-strong)] [&:hover:not(:disabled)]:[background:var(--ih-panel-hover)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:outline-offset-[1px] [&:disabled]:opacity-[0.38] [&:disabled]:cursor-default transport-button p-[2px_8px] text-[11px] font-medium transport-button--text${snapEnabled ? " [border-color:var(--ih-accent)] [background:var(--ih-accent-soft)] text-[var(--ih-accent-bright)] transport-button--active" : ""}`}
          data-testid="arrangement-snap-toggle"
          aria-label="Toggle grid snap"
          aria-pressed={snapEnabled}
          title="Snap loop edits and seeks to grid (G)"
          onClick={() => {
            onSetSnapEnabled(!snapEnabled);
          }}
        >
          <span aria-hidden="true">⌗</span>
          <span>Snap</span>
        </button>
        <select
          className="min-h-[26px] p-[1px_4px] [border:1px_solid_var(--ih-border)] rounded-[4px] [background:var(--ih-panel)] text-[var(--ih-text)] [font:inherit] text-[11px] cursor-pointer [&:hover:not(:disabled)]:[border-color:var(--ih-border-strong)] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:-outline-offset-[1px] [&:disabled]:opacity-[0.5] [&:disabled]:cursor-default [&_option]:[background:var(--ih-panel)] [&_option]:text-[var(--ih-text)] arrangement-select"
          data-testid="arrangement-snap-grid"
          aria-label="Snap grid resolution"
          value={safeSnapTicks}
          title="Grid snap resolution"
          onChange={(event) => {
            onSetSnapTicks(clampSnapTicks(Number(event.currentTarget.value)));
          }}
        >
          {selectOptions.map((option) => (
            <option key={option.ticks} value={option.ticks}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
      <div
        className="inline-flex items-center gap-[2px] p-[2px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-inset)] arrangement-zoom"
        role="group"
        aria-label="Timeline zoom"
      >
        <button
          type="button"
          className="min-w-[26px] min-h-[26px] p-[1px_6px] [border:1px_solid_transparent] rounded-[4px] [background:transparent] text-[var(--ih-text)] [font:inherit] text-[12px] font-semibold leading-[1] cursor-pointer [&:hover:not(:disabled)]:[border-color:var(--ih-border-strong)] [&:hover:not(:disabled)]:[background:var(--ih-panel-hover)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:disabled]:opacity-[0.35] [&:disabled]:cursor-default arrangement-zoom__button"
          data-testid="arrangement-zoom-out"
          aria-label="Zoom out timeline"
          title="Zoom out (−)"
          disabled={!viewport.canZoomOut}
          onClick={viewport.zoomOut}
        >
          −
        </button>
        <span
          className="min-w-[42px] text-[var(--ih-muted)] [font-family:var(--ih-mono)] text-[10px] [font-variant-numeric:tabular-nums] text-center arrangement-zoom__label"
          data-testid="arrangement-zoom-label"
          data-pixels-per-quarter={viewport.pixelsPerQuarter}
          title="Timeline zoom"
        >
          {String(percent)}%
        </span>
        <button
          type="button"
          className="min-w-[26px] min-h-[26px] p-[1px_6px] [border:1px_solid_transparent] rounded-[4px] [background:transparent] text-[var(--ih-text)] [font:inherit] text-[12px] font-semibold leading-[1] cursor-pointer [&:hover:not(:disabled)]:[border-color:var(--ih-border-strong)] [&:hover:not(:disabled)]:[background:var(--ih-panel-hover)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:disabled]:opacity-[0.35] [&:disabled]:cursor-default arrangement-zoom__button"
          data-testid="arrangement-zoom-in"
          aria-label="Zoom in timeline"
          title="Zoom in (+)"
          disabled={!viewport.canZoomIn}
          onClick={viewport.zoomIn}
        >
          +
        </button>
        <button
          type="button"
          className="min-w-[26px] min-h-[26px] p-[1px_6px] [border:1px_solid_transparent] rounded-[4px] [background:transparent] text-[var(--ih-text)] [font:inherit] text-[12px] font-semibold leading-[1] cursor-pointer [&:hover:not(:disabled)]:[border-color:var(--ih-border-strong)] [&:hover:not(:disabled)]:[background:var(--ih-panel-hover)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:disabled]:opacity-[0.35] [&:disabled]:cursor-default arrangement-zoom__button text-[10px] font-medium text-[var(--ih-muted)] arrangement-zoom__button--reset"
          data-testid="arrangement-zoom-reset"
          aria-label="Reset timeline zoom"
          title="Reset zoom (0)"
          onClick={viewport.resetZoom}
        >
          Reset
        </button>
      </div>
      <button
        type="button"
        className="inline-flex items-center justify-center gap-[4px] min-w-[30px] min-h-[28px] p-[2px_7px] [border:1px_solid_transparent] rounded-[4px] [background:transparent] text-[var(--ih-text)] [font:inherit] text-[12px] font-semibold leading-[1] cursor-pointer [&:hover:not(:disabled)]:[border-color:var(--ih-border-strong)] [&:hover:not(:disabled)]:[background:var(--ih-panel-hover)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:outline-offset-[1px] [&:disabled]:opacity-[0.38] [&:disabled]:cursor-default transport-button p-[2px_8px] text-[11px] font-medium transport-button--text"
        data-testid="arrangement-shortcuts-toggle"
        aria-label="Keyboard shortcuts"
        aria-expanded={shortcutsOpen}
        title="Keyboard shortcuts (?)"
        onClick={onToggleShortcuts}
      >
        ?
      </button>
    </div>
  );
}
