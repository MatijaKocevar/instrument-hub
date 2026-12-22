import { variantClass } from "../../../class-variants";
import type { ReactElement } from "react";

import { NavLink } from "./nav-link";
import { PHASE_LABEL } from "../utils/phase-label";
import { ProjectMenu } from "./project-menu";
import {
  AUDIO_ITEM,
  SETTINGS_ITEM,
  WORKSPACE_ITEMS,
  type ShellNavProps,
} from "../utils/navigation";
import type { ShellData } from "../hooks/use-shell-data";

export function Sidebar({
  shell,
  route,
  navigate,
  prefetch,
  phase,
  lanEnabled,
  paired,
  version,
}: ShellNavProps & { readonly shell: ShellData }): ReactElement {
  return (
    <aside
      className="sticky top-[0] z-[30] flex flex-col gap-[var(--ih-space-4)] self-start h-[100vh] p-[var(--shell-inner-padding)] [border-right:1px_solid_var(--ih-border)] [background:linear-gradient(180deg,_#282828_0%,_#232323_100%)] overflow-visible max-[900px]:hidden shell__sidebar"
      data-testid="app-sidebar"
      data-collapsed="false"
    >
      <div className="flex items-center gap-[var(--ih-space-2)] p-[0_2px] shell__brand">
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

      <div
        className="flex flex-col gap-[var(--ih-space-1)] mb-[var(--ih-space-1)] pb-[var(--ih-space-3)] [border-bottom:1px_solid_var(--ih-border)] shell__project"
        data-testid="sidebar-project"
      >
        <ProjectMenu shell={shell} />
      </div>

      <nav
        className="flex flex-col gap-[2px] shell__nav"
        aria-label="Workspace"
        data-testid="app-nav"
      >
        <p className="m-[0_0_var(--ih-space-1)] p-[0_6px] text-[var(--ih-dim)] text-[12px] font-bold tracking-[0.12em] uppercase shell__nav-title">
          Workspace
        </p>
        {WORKSPACE_ITEMS.map((item) => (
          <NavLink
            key={item.route}
            item={item}
            route={route}
            navigate={navigate}
            prefetch={prefetch}
          />
        ))}
      </nav>

      <div
        className="flex flex-col gap-[var(--ih-space-1)] mt-[auto] pt-[var(--ih-space-3)] [border-top:1px_solid_var(--ih-border)] shell__account"
        data-testid="settings-group"
      >
        <p className="m-[0_0_var(--ih-space-1)] p-[0_6px] text-[var(--ih-dim)] text-[12px] font-bold tracking-[0.12em] uppercase shell__nav-title">
          Settings &amp; Account
        </p>
        <nav
          className="flex flex-col gap-[2px] shell__nav"
          aria-label="Settings and account"
          data-testid="settings-nav"
        >
          <NavLink
            item={SETTINGS_ITEM}
            route={route}
            navigate={navigate}
            prefetch={prefetch}
          />
          <NavLink
            item={AUDIO_ITEM}
            route={route}
            navigate={navigate}
            prefetch={prefetch}
          />
        </nav>

        <p
          className="flex items-center flex-wrap gap-[var(--ih-space-1)] m-[0] p-[0_6px] text-[var(--ih-muted)] text-[12px] shell__session"
          data-testid="sidebar-session"
          data-phase={phase}
          data-lan={lanEnabled ? "true" : "false"}
          data-paired={paired ? "true" : "false"}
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
          className="m-[0] p-[0_6px] text-[var(--ih-dim)] [font-family:var(--ih-mono)] text-[12px] [font-variant-numeric:tabular-nums] shell__version"
          data-testid="sidebar-version"
        >
          v{version}
        </p>
      </div>
    </aside>
  );
}
