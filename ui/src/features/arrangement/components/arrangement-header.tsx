import { variantClass } from "../../../class-variants";
import type { ReactElement } from "react";

import type { ProjectStatus } from "../../../state/utils/project-status";
import type { ArrangementEngineSummary } from "../types/arrangement-types";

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
    <header
      className="flex flex-wrap items-end justify-between gap-[var(--ih-space-2)] pb-[10px] [border-bottom:1px_solid_var(--ih-border)] max-[900px]:items-start max-[640px]:items-center max-[640px]:pb-[6px] arrangement-header"
      data-testid="arrangement-header"
    >
      <div className="min-w-[0] arrangement-header__title">
        <p className="m-[0_0_2px] text-[var(--ih-muted)] text-[11px] font-bold tracking-[0.12em] uppercase arrangement-header__eyebrow">
          Workspace
        </p>
        <h1 className="m-[0] text-[var(--ih-text-bright)] text-[18px] font-semibold leading-[1.2] max-[640px]:text-[16px] arrangement-header__heading">
          Arrangement
        </h1>
        <p className="m-[3px_0_0] text-[var(--ih-muted)] text-[12px] max-[640px]:hidden arrangement-header__lede">
          Multi-track timeline — transport, loop bracket and clip previews.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-[6px] max-[900px]:justify-start arrangement-header__meta">
        <div
          className={`inline-flex items-center gap-[6px] min-h-[28px] p-[3px_9px] [border:1px_solid_var(--ih-border)] rounded-[999px] [background:var(--ih-panel)] text-[var(--ih-muted)] text-[11px] whitespace-nowrap arrangement-engine ${variantClass("arrangement-engine--", engineTone(engine))} arrangement-engine--${engineTone(engine)}`}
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
          <span
            className="w-[7px] h-[7px] rounded-[999px] [background:var(--ih-dim)] [.arrangement-engine--ready_&]:[background:var(--ih-success)] [.arrangement-engine--ready_&]:shadow-[0_0_6px_rgb(121_188_121_/_70%)] [.arrangement-engine--warming_&]:[background:var(--ih-warning)] [.arrangement-engine--warming_&]:animate-[arrangement-pulse_1.1s_ease-in-out_infinite] [.arrangement-engine--error_&]:[background:var(--ih-danger)] motion-reduce:[.arrangement-engine--warming_&]:animate-none arrangement-engine__dot"
            aria-hidden="true"
          />
          <span className="text-[var(--ih-text-bright)] font-semibold arrangement-engine__label">
            {engineLabel(engine)}
          </span>
          <span className="text-[var(--ih-muted)] [font-family:var(--ih-mono)] text-[10px] arrangement-engine__detail">
            {String(engine.readyCount)}/{String(engine.totalCount)} ready
          </span>
        </div>

        <span
          className={`inline-flex items-center gap-[5px] min-w-[0] min-h-[28px] max-w-[280px] p-[3px_9px] [border:1px_solid_var(--ih-border)] rounded-[999px] [background:var(--ih-panel)] text-[var(--ih-muted)] text-[11px] whitespace-nowrap max-[640px]:max-w-[100%] arrangement-project ${variantClass("arrangement-project--", project.state)} arrangement-project--${project.state}`}
          data-testid="arrangement-project-status"
          data-state={project.state}
          title={
            project.error.length > 0
              ? project.error
              : `${project.name.length > 0 ? project.name : "No project"} · ${project.label}`
          }
        >
          <span className="max-w-[130px] overflow-hidden text-[var(--ih-text-bright)] font-semibold text-ellipsis arrangement-project__name">
            {project.name.length > 0 ? project.name : "No project"}
          </span>
          <span className="overflow-hidden text-ellipsis arrangement-project__state">
            {project.label}
          </span>
        </span>

        <span
          className="inline-flex items-center gap-[6px] min-h-[28px] p-[3px_9px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-panel)] text-[var(--ih-text)] text-[10px] whitespace-nowrap [font-family:var(--ih-mono)] [font-variant-numeric:tabular-nums] overflow-hidden text-ellipsis max-w-[100%] [border-color:var(--ih-border)] arrangement-selection"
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
