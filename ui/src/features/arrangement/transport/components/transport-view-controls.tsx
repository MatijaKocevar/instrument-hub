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

const BUTTON_BASE =
  "inline-flex h-[22px] min-w-[22px] flex-none items-center justify-center gap-[3px] border border-transparent bg-transparent px-[4px] text-[10px] font-medium leading-none text-[var(--ab-text)] hover:bg-[var(--ab-hover)] hover:text-[var(--ab-text-bright)] disabled:cursor-default disabled:opacity-35 transport-button transport-button--text";

const BUTTON_ACTIVE =
  "!border-[#c57d1c] !bg-[var(--ab-orange)] !text-[#191919] hover:!bg-[var(--ab-orange-bright)] hover:!text-[#191919] transport-button--active";

const SELECT_CLASS =
  "h-[22px] min-w-[0] border border-[var(--ab-line)] bg-[var(--ab-deep)] px-[2px] text-[10px] text-[var(--ab-text)] outline-none hover:border-[var(--ab-line-soft)] focus-visible:border-[var(--ab-orange)] disabled:cursor-default disabled:opacity-45 [&_option]:bg-[var(--ab-row)] [&_option]:text-[var(--ab-text)] arrangement-select";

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
      className="inline-flex h-[22px] flex-none flex-nowrap items-center gap-[2px] min-w-[0] ml-auto arrangement-view"
      role="group"
      aria-label="Timeline view controls"
    >
      <button
        type="button"
        className={`${BUTTON_BASE}${followEnabled ? ` ${BUTTON_ACTIVE}` : ""}`}
        data-testid="arrangement-follow-toggle"
        aria-label="Toggle follow playhead"
        aria-pressed={followEnabled}
        title="Follow playhead during playback (F)"
        data-help="Keep the timeline scrolled to the playhead while playing."
        onClick={() => {
          onSetFollowEnabled(!followEnabled);
        }}
      >
        <span aria-hidden="true">⇥</span>
        <span className="max-[1300px]:hidden">Follow</span>
      </button>
      <div
        className="inline-flex h-[22px] items-center gap-[1px] min-w-[0] arrangement-snap"
        role="group"
        aria-label="Snap"
      >
        <button
          type="button"
          className={`${BUTTON_BASE}${snapEnabled ? ` ${BUTTON_ACTIVE}` : ""}`}
          data-testid="arrangement-snap-toggle"
          aria-label="Toggle grid snap"
          aria-pressed={snapEnabled}
          title="Snap loop edits and seeks to grid (G)"
          data-help="Snap clip edits, loop edits and seeks to the grid."
          onClick={() => {
            onSetSnapEnabled(!snapEnabled);
          }}
        >
          <span aria-hidden="true">⌗</span>
          <span className="max-[1300px]:hidden">Snap</span>
        </button>
        <select
          className={SELECT_CLASS}
          data-testid="arrangement-snap-grid"
          aria-label="Snap grid resolution"
          data-help="Choose the grid resolution used when snapping is on."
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
        className="inline-flex h-[22px] items-center gap-[1px] border-l border-[var(--ab-line)] pl-[2px] arrangement-zoom"
        role="group"
        aria-label="Timeline zoom"
      >
        <button
          type="button"
          className={`${BUTTON_BASE} arrangement-zoom__button`}
          data-testid="arrangement-zoom-out"
          aria-label="Zoom out timeline"
          title="Zoom out (−)"
          data-help="Zoom out to see more bars on the timeline."
          disabled={!viewport.canZoomOut}
          onClick={viewport.zoomOut}
        >
          −
        </button>
        <span
          className="min-w-[36px] text-[var(--ab-muted)] [font-family:var(--ih-mono)] text-[9px] [font-variant-numeric:tabular-nums] text-center arrangement-zoom__label"
          data-testid="arrangement-zoom-label"
          data-pixels-per-quarter={viewport.pixelsPerQuarter}
          title="Timeline zoom"
          data-help-body="Current timeline zoom level relative to the default scale."
        >
          {String(percent)}%
        </span>
        <button
          type="button"
          className={`${BUTTON_BASE} arrangement-zoom__button`}
          data-testid="arrangement-zoom-in"
          aria-label="Zoom in timeline"
          title="Zoom in (+)"
          data-help="Zoom in to show more detail on the timeline."
          disabled={!viewport.canZoomIn}
          onClick={viewport.zoomIn}
        >
          +
        </button>
        <button
          type="button"
          className={`${BUTTON_BASE} px-[5px] text-[9px] arrangement-zoom__button arrangement-zoom__button--reset`}
          data-testid="arrangement-zoom-reset"
          aria-label="Reset timeline zoom"
          title="Reset zoom (0)"
          data-help="Return the timeline zoom to the default scale."
          onClick={viewport.resetZoom}
        >
          Reset
        </button>
      </div>
      <button
        type="button"
        className={`${BUTTON_BASE} ml-[2px] border-l border-l-[var(--ab-line)] pl-[6px]`}
        data-testid="arrangement-shortcuts-toggle"
        aria-label="Keyboard shortcuts"
        aria-expanded={shortcutsOpen}
        title="Keyboard shortcuts (?)"
        data-help="Show the arrangement keyboard shortcut reference."
        onClick={onToggleShortcuts}
      >
        ?
      </button>
    </div>
  );
}
