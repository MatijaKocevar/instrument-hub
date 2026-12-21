import type { ReactElement } from "react";

import type { ControlTransport } from "../../api/client";
import type { ArrangementEngineSummary } from "./arrangementTypes";
import { DEFAULT_ZOOM } from "./timelineModel";
import type { TimelineViewportModel } from "./useTimelineViewport";

interface ArrangementHeaderProps {
  readonly engine: ArrangementEngineSummary;
  readonly transport: ControlTransport | null;
  readonly viewport: TimelineViewportModel;
  readonly selectedClipId: string | null;
  readonly selectedClipName: string | null;
}

function engineLabel(engine: ArrangementEngineSummary): string {
  if (engine.state === "error") return "Engine error";
  if (engine.state === "warming") return "Warming instruments";
  if (engine.state === "playing") return "Playing";
  if (engine.ready) return "Ready";
  if (engine.active) return "Preparing";

  return "Arrangement inactive";
}

function engineTone(engine: ArrangementEngineSummary): string {
  if (engine.state === "error") return "error";
  if (engine.state === "warming") return "warming";
  if (engine.ready || engine.state === "playing") return "ready";

  return "idle";
}

export function ArrangementHeader({
  engine,
  transport,
  viewport,
  selectedClipId,
  selectedClipName,
}: ArrangementHeaderProps): ReactElement {
  const percent = Math.round((viewport.pixelsPerQuarter / DEFAULT_ZOOM) * 100);
  const transportLabel =
    transport === null
      ? "Awaiting transport"
      : `${transport.playing ? "Playing" : "Stopped"} · ${String(
          transport.bar,
        )}.${String(transport.beat)}.${String(transport.sixteenth)} · ${String(
          transport.bpm,
        )} BPM · ${String(transport.timeSignature.numerator)}/${String(
          transport.timeSignature.denominator,
        )}`;

  return (
    <header className="arrangement-header" data-testid="arrangement-header">
      <div className="arrangement-header__title">
        <p className="arrangement-header__eyebrow">Workspace</p>
        <h1 className="arrangement-header__heading">Arrangement</h1>
        <p className="arrangement-header__lede">
          Read-only timeline — lanes, route controls and playhead.
        </p>
      </div>

      <div className="arrangement-header__meta">
        <div
          className={`arrangement-engine arrangement-engine--${engineTone(engine)}`}
          data-testid="arrangement-engine-status"
          data-state={engine.state}
          data-active={engine.active ? "true" : "false"}
          data-ready={engine.ready ? "true" : "false"}
          data-ready-tracks={engine.readyCount}
          data-warming-tracks={engine.warmingCount}
          data-error-tracks={engine.errorCount}
          data-total-tracks={engine.totalCount}
          title={
            engine.state === "error" && engine.error.length > 0
              ? engine.error
              : undefined
          }
        >
          <span className="arrangement-engine__dot" aria-hidden="true" />
          <span className="arrangement-engine__label">
            {engineLabel(engine)}
          </span>
          <span className="arrangement-engine__detail">
            {String(engine.readyCount)}/{String(engine.totalCount)} ready
          </span>
        </div>

        <span
          className="arrangement-transport-readout"
          data-testid="arrangement-transport-readout"
          data-playing={transport?.playing === true ? "true" : "false"}
        >
          {transportLabel}
        </span>

        <span
          className="arrangement-selection"
          data-testid="arrangement-selection"
          data-selected-clip-id={selectedClipId ?? ""}
        >
          {selectedClipName !== null
            ? `Selected: ${selectedClipName}`
            : "No clip selected"}
        </span>

        <div
          className="arrangement-zoom"
          role="group"
          aria-label="Timeline zoom"
        >
          <button
            type="button"
            className="arrangement-zoom__button"
            data-testid="arrangement-zoom-out"
            aria-label="Zoom out timeline"
            disabled={!viewport.canZoomOut}
            onClick={viewport.zoomOut}
          >
            −
          </button>
          <span
            className="arrangement-zoom__label"
            data-testid="arrangement-zoom-label"
            data-pixels-per-quarter={viewport.pixelsPerQuarter}
          >
            {String(percent)}%
          </span>
          <button
            type="button"
            className="arrangement-zoom__button"
            data-testid="arrangement-zoom-in"
            aria-label="Zoom in timeline"
            disabled={!viewport.canZoomIn}
            onClick={viewport.zoomIn}
          >
            +
          </button>
          <button
            type="button"
            className="arrangement-zoom__button arrangement-zoom__button--reset"
            data-testid="arrangement-zoom-reset"
            onClick={viewport.resetZoom}
          >
            Reset
          </button>
        </div>
      </div>
    </header>
  );
}
