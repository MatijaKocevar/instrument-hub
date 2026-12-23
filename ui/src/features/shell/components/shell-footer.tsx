import type { ReactElement } from "react";

import { PHASE_LABEL } from "../utils/phase-label";
import type { ShellData } from "../hooks/use-shell-data";

export function ShellFooter({
  shell,
}: {
  readonly shell: ShellData;
}): ReactElement {
  const { app, state, armedSlot, version } = shell;
  const lanEnabled = app.pairing?.lanEnabled === true;

  return (
    <footer
      className="flex h-[20px] flex-none items-center justify-between gap-[8px] border-t border-[var(--ab-line)] bg-[var(--ab-stage)] px-[8px] text-[10px] leading-none text-[var(--ab-muted)] app__footer"
      data-testid="app-footer"
    >
      <span
        className="flex min-w-0 items-center gap-[8px] [font-variant-numeric:tabular-nums] app__status"
        data-testid="app-status"
        data-phase={app.phase}
      >
        <span className="truncate">
          {state === null
            ? "Waiting for device state"
            : `${PHASE_LABEL[app.phase]} · ${state.slots.length} slots · armed ${armedSlot < 0 ? "none" : armedSlot + 1}`}
        </span>
        <span
          className="hidden flex-none text-[var(--ab-dim)] sm:inline"
          aria-hidden="true"
        >
          |
        </span>
        <span className="hidden flex-none text-[var(--ab-dim)] sm:inline">
          LAN {lanEnabled ? "on" : "off"}
        </span>
      </span>
      <span className="flex flex-none items-center gap-[10px] app__footer-actions">
        <span className="hidden text-[var(--ab-dim)] md:inline">
          Instrument Hub
        </span>
        <span className="[font-family:var(--ih-mono)] [font-variant-numeric:tabular-nums] app__version">
          v{version}
        </span>
      </span>
    </footer>
  );
}
