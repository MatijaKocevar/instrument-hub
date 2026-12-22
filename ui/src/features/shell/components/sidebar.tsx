import { variantClass } from "../../../class-variants";
import type { ReactElement } from "react";

import { PHASE_LABEL } from "../utils/phase-label";
import { SidebarEffects } from "./sidebar-effects";
import type { ShellData } from "../hooks/use-shell-data";

export function Sidebar({
  shell,
}: {
  readonly shell: ShellData;
}): ReactElement {
  const { app } = shell;
  const phase = app.phase;
  const lanEnabled = app.pairing?.lanEnabled === true;
  const version = shell.version;

  return (
    <aside
      className="sticky top-[var(--app-menubar-height)] z-[30] flex flex-col gap-[var(--ih-space-3)] self-start h-[calc(100vh-var(--app-menubar-height))] p-[var(--shell-inner-padding)] [border-right:1px_solid_var(--ih-border)] [background:linear-gradient(180deg,_#282828_0%,_#232323_100%)] overflow-hidden max-[900px]:hidden shell__sidebar"
      data-testid="app-sidebar"
      data-collapsed="false"
    >
      <div className="flex flex-none items-center gap-[var(--ih-space-2)] p-[0_2px] shell__brand">
        <span
          className="grid [place-items:center] w-[24px] h-[24px] flex-none rounded-[var(--ih-radius)] [background:var(--ih-accent)] text-[#161616] text-[11px] font-extrabold tracking-[0.04em] shell__mark"
          aria-hidden="true"
        >
          IH
        </span>
        <span className="flex flex-col gap-[1px] min-w-[0] shell__brand-text">
          <span
            className="text-[var(--ih-text-bright)] text-[14px] font-semibold tracking-[0.01em] shell__brand-name"
            data-testid="sidebar-title"
          >
            Instrument Hub
          </span>
          <span className="text-[var(--ih-dim)] text-[12px] shell__brand-lede">
            Audio workspace
          </span>
        </span>
      </div>

      <SidebarEffects plugins={app.plugins?.plugins ?? null} />

      <div
        className="flex flex-none flex-col gap-[2px] pt-[var(--ih-space-2)] [border-top:1px_solid_var(--ih-border)] shell__account"
        data-testid="settings-group"
      >
        <p
          className="flex items-center flex-wrap gap-[var(--ih-space-1)] m-[0] px-[2px] text-[var(--ih-muted)] text-[12px] shell__session"
          data-testid="sidebar-session"
          data-phase={phase}
          data-lan={lanEnabled ? "true" : "false"}
        >
          <span
            className={`w-[6px] h-[6px] rounded-[999px] [background:var(--ih-dim)] shell__dot ${variantClass("shell__dot--", phase)} shell__dot--${phase}`}
            aria-hidden="true"
          />
          {PHASE_LABEL[phase]}
          <span className="text-[var(--ih-dim)] shell__session-detail">
            {lanEnabled ? "LAN on" : "LAN off"}
          </span>
        </p>
        <p
          className="m-[0] px-[2px] text-[var(--ih-dim)] [font-family:var(--ih-mono)] text-[11px] [font-variant-numeric:tabular-nums] shell__version"
          data-testid="sidebar-version"
        >
          v{version}
        </p>
      </div>
    </aside>
  );
}
