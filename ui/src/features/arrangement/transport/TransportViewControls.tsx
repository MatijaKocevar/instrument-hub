import type { ReactElement } from "react";

import {
  DEFAULT_ZOOM,
  barTicksFor,
  clampSnapTicks,
  type TimeSignature,
} from "../timelineModel";
import type { TimelineViewportModel } from "../useTimelineViewport";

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
      className="arrangement-view"
      role="group"
      aria-label="Timeline view controls"
    >
      <button
        type="button"
        className={`transport-button transport-button--text${followEnabled ? " transport-button--active" : ""}`}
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
      <div className="arrangement-snap" role="group" aria-label="Snap">
        <button
          type="button"
          className={`transport-button transport-button--text${snapEnabled ? " transport-button--active" : ""}`}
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
          className="arrangement-select"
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
      <div className="arrangement-zoom" role="group" aria-label="Timeline zoom">
        <button
          type="button"
          className="arrangement-zoom__button"
          data-testid="arrangement-zoom-out"
          aria-label="Zoom out timeline"
          title="Zoom out (−)"
          disabled={!viewport.canZoomOut}
          onClick={viewport.zoomOut}
        >
          −
        </button>
        <span
          className="arrangement-zoom__label"
          data-testid="arrangement-zoom-label"
          data-pixels-per-quarter={viewport.pixelsPerQuarter}
          title="Timeline zoom"
        >
          {String(percent)}%
        </span>
        <button
          type="button"
          className="arrangement-zoom__button"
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
          className="arrangement-zoom__button arrangement-zoom__button--reset"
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
        className="transport-button transport-button--text"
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
