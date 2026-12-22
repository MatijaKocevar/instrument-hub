import type { ReactElement } from "react";

import { PHASE_LABEL } from "../utils/phase-label";
import type { ShellData } from "../hooks/use-shell-data";

export function ShellFooter({
  shell,
}: {
  readonly shell: ShellData;
}): ReactElement {
  const { app, state, armedSlot, version } = shell;

  return (
    <footer
      className="[.app[data-route=arrangement]_&]:hidden [.app[data-route=grid]_&]:hidden flex items-center justify-between flex-wrap gap-[var(--ih-space-2)] pt-[var(--ih-space-2)] [border-top:1px_solid_var(--ih-border)] text-[var(--ih-muted)] text-[13px] app__footer"
      data-testid="app-footer"
    >
      <span
        className="[font-family:var(--ih-mono)] [font-variant-numeric:tabular-nums] app__status"
        data-testid="app-status"
        data-phase={app.phase}
      >
        {state === null
          ? "Waiting for device state"
          : `${PHASE_LABEL[app.phase]} · ${state.slots.length} slots · armed ${armedSlot < 0 ? "none" : armedSlot + 1}`}
      </span>
      <span className="flex items-center gap-[var(--ih-space-2)] app__footer-actions">
        <span className="[font-family:var(--ih-mono)] [font-variant-numeric:tabular-nums] app__version">
          v{version}
        </span>
      </span>
    </footer>
  );
}
