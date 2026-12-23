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
      className="flex flex-wrap items-end justify-between gap-[6px] border-b border-[var(--ab-line)] bg-[var(--ab-stage)] px-[8px] pb-[6px] pt-[4px] max-[900px]:items-start max-[640px]:items-center max-[640px]:pb-[4px] arrangement-header"
      data-testid="arrangement-header"
    >
      <div className="min-w-[0] arrangement-header__title">
        <p className="m-[0_0_1px] text-[9px] font-bold uppercase tracking-[0.1em] text-[var(--ab-muted)] arrangement-header__eyebrow">
          Workspace
        </p>
        <h1 className="m-[0] text-[12px] font-bold leading-[1.2] text-[var(--ab-text-bright)] arrangement-header__heading">
          Arrangement
        </h1>
        <p className="m-[2px_0_0] text-[10px] text-[var(--ab-muted)] max-[640px]:hidden arrangement-header__lede">
          Multi-track timeline — transport, loop bracket and clip previews.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-[4px] max-[900px]:justify-start arrangement-header__meta">
        <div
          className={`inline-flex h-[22px] items-center gap-[5px] border border-[var(--ab-line)] bg-[var(--ab-deep)] px-[6px] text-[10px] whitespace-nowrap text-[var(--ab-muted)] arrangement-engine ${variantClass("arrangement-engine--", engineTone(engine))} arrangement-engine--${engineTone(engine)}`}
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
            className="h-[6px] w-[6px] bg-[var(--ab-dim)] [.arrangement-engine--ready_&]:bg-[var(--ab-green)] [.arrangement-engine--warming_&]:bg-[var(--ab-yellow)] [.arrangement-engine--warming_&]:animate-[arrangement-pulse_1.1s_ease-in-out_infinite] [.arrangement-engine--error_&]:bg-[var(--ab-red)] motion-reduce:[.arrangement-engine--warming_&]:animate-none arrangement-engine__dot"
            aria-hidden="true"
          />
          <span className="font-semibold text-[var(--ab-text-bright)] arrangement-engine__label">
            {engineLabel(engine)}
          </span>
          <span className="text-[9px] text-[var(--ab-muted)] [font-family:var(--ih-mono)] arrangement-engine__detail">
            {String(engine.readyCount)}/{String(engine.totalCount)} ready
          </span>
        </div>

        <span
          className={`inline-flex h-[22px] max-w-[280px] min-w-[0] items-center gap-[4px] border border-[var(--ab-line)] bg-[var(--ab-deep)] px-[6px] text-[10px] whitespace-nowrap text-[var(--ab-muted)] max-[640px]:max-w-[100%] arrangement-project ${variantClass("arrangement-project--", project.state)} arrangement-project--${project.state}`}
          data-testid="arrangement-project-status"
          data-state={project.state}
          title={
            project.error.length > 0
              ? project.error
              : `${project.name.length > 0 ? project.name : "No project"} · ${project.label}`
          }
        >
          <span className="max-w-[130px] overflow-hidden text-ellipsis font-semibold text-[var(--ab-text-bright)] arrangement-project__name">
            {project.name.length > 0 ? project.name : "No project"}
          </span>
          <span className="overflow-hidden text-ellipsis arrangement-project__state">
            {project.label}
          </span>
        </span>

        <span
          className="inline-flex h-[22px] max-w-[100%] items-center gap-[5px] overflow-hidden border border-[var(--ab-line)] bg-[var(--ab-deep)] px-[6px] text-[10px] whitespace-nowrap text-[var(--ab-text)] text-ellipsis [font-family:var(--ih-mono)] [font-variant-numeric:tabular-nums] arrangement-selection"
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
