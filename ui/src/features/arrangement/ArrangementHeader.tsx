import type { ReactElement } from "react";

import type { ProjectStatus } from "../../state/projectStatus";
import type { ArrangementEngineSummary } from "./arrangementTypes";

interface ArrangementHeaderProps {
  readonly engine: ArrangementEngineSummary;
  readonly project: ProjectStatus;
  readonly selectedClipId: string | null;
  readonly selectedClipName: string | null;
  readonly selectedCount: number;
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
  project,
  selectedClipId,
  selectedClipName,
  selectedCount,
}: ArrangementHeaderProps): ReactElement {
  return (
    <header className="arrangement-header" data-testid="arrangement-header">
      <div className="arrangement-header__title">
        <p className="arrangement-header__eyebrow">Workspace</p>
        <h1 className="arrangement-header__heading">Arrangement</h1>
        <p className="arrangement-header__lede">
          Multi-track timeline — transport, loop bracket and clip previews.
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
          className={`arrangement-project arrangement-project--${project.state}`}
          data-testid="arrangement-project-status"
          data-state={project.state}
          title={
            project.error.length > 0
              ? project.error
              : `${project.name.length > 0 ? project.name : "No project"} · ${project.label}`
          }
        >
          <span className="arrangement-project__name">
            {project.name.length > 0 ? project.name : "No project"}
          </span>
          <span className="arrangement-project__state">{project.label}</span>
        </span>

        <span
          className="arrangement-selection"
          data-testid="arrangement-selection"
          data-selected-clip-id={selectedClipId ?? ""}
          data-selected-count={selectedCount}
        >
          {selectedCount > 1
            ? `${String(selectedCount)} clips selected`
            : selectedClipName !== null
              ? `Selected: ${selectedClipName}`
              : "No clip selected"}
        </span>
      </div>
    </header>
  );
}
