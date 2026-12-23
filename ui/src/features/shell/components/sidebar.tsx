import { variantClass } from "../../../class-variants";
import type { ReactElement } from "react";

import { InfoPanel } from "../../../ui";
import { PHASE_LABEL } from "../utils/phase-label";
import { SidebarEffects } from "./sidebar-effects";
import type { ShellData } from "../hooks/use-shell-data";
import type { ShellRoute } from "../../../state/utils/router";

export function Sidebar({
  shell,
  route,
}: {
  readonly shell: ShellData;
  readonly route: ShellRoute;
}): ReactElement {
  const { app } = shell;
  const phase = app.phase;
  const lanEnabled = app.pairing?.lanEnabled === true;
  const version = shell.version;
  const isWorkspace = route === "grid" || route === "arrangement";

  return (
    <aside
      className="flex h-full min-h-0 flex-col overflow-hidden border-r border-[var(--ab-line)] bg-[var(--ab-row)] shell__sidebar"
      data-testid="app-sidebar"
      data-collapsed="false"
    >
      <div className="flex h-[24px] flex-none items-center gap-[6px] border-b border-[var(--ab-line)] bg-[var(--ab-stage)] px-[7px] shell__brand">
        <span
          className="grid h-[15px] w-[15px] flex-none place-items-center bg-[var(--ab-orange)] text-[8px] font-bold leading-none tracking-[-0.02em] text-[#191919] shell__mark"
          aria-hidden="true"
        >
          IH
        </span>
        <span
          className="min-w-0 flex-1 truncate text-[11px] font-bold leading-none text-[var(--ab-text-bright)] shell__brand-name"
          data-testid="sidebar-title"
        >
          Instrument Hub
        </span>
        <span
          className="flex flex-none items-center gap-[4px] text-[9px] leading-none text-[var(--ab-muted)] shell__session"
          data-testid="sidebar-session"
          data-phase={phase}
          data-lan={lanEnabled ? "true" : "false"}
          title="Engine connection and LAN state"
        >
          <span
            className={`h-[5px] w-[5px] flex-none rounded-full [background:var(--ih-dim)] shell__dot ${variantClass("shell__dot--", phase)} shell__dot--${phase}`}
            aria-hidden="true"
          />
          {PHASE_LABEL[phase]}
        </span>
      </div>

      <SidebarEffects plugins={app.plugins?.plugins ?? null} />

      <div
        className="flex h-[18px] flex-none items-center justify-between gap-[6px] border-t border-[var(--ab-line)] bg-[var(--ab-stage)] px-[7px] text-[9px] leading-none text-[var(--ab-dim)] shell__account"
        data-testid="settings-group"
      >
        <span className="flex items-center gap-[5px]">
          <span
            className={`h-[5px] w-[5px] rounded-full [background:var(--ih-dim)] shell__dot ${variantClass("shell__dot--", phase)} shell__dot--${phase}`}
            aria-hidden="true"
          />
          <span className="text-[var(--ab-muted)]">
            LAN {lanEnabled ? "on" : "off"}
          </span>
        </span>
        <span
          className="[font-family:var(--ih-mono)] [font-variant-numeric:tabular-nums] shell__version"
          data-testid="sidebar-version"
        >
          v{version}
        </span>
      </div>

      {isWorkspace ? null : <InfoPanel route={route} />}
    </aside>
  );
}
