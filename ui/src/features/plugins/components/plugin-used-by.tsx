import type { ReactElement } from "react";

import type { PluginAssignment } from "../utils/model";

interface PluginUsedByProps {
  readonly usage: readonly PluginAssignment[];
}

function padSlot(slot: number): string {
  return String(slot + 1).padStart(2, "0");
}

export function PluginUsedBy({ usage }: PluginUsedByProps): ReactElement {
  if (usage.length === 0) {
    return (
      <p
        className="m-[0] text-[var(--ih-dim)] text-[11px] plugins__unused"
        data-testid="plugin-unused"
      >
        Not assigned to a patch.
      </p>
    );
  }

  return (
    <div
      className="flex flex-wrap items-baseline gap-[var(--ih-space-1)_var(--ih-space-2)] p-[5px_0_0] [border:0] [border-top:1px_solid_var(--ih-info)] rounded-[0] [background:transparent] plugins__used"
      data-testid="plugin-used-by"
      data-count={usage.length}
    >
      <span className="text-[var(--ih-info)] text-[10px] font-bold tracking-[0.08em] uppercase plugins__used-label">
        Used by
      </span>
      <ul className="flex flex-wrap gap-[var(--ih-space-1)_var(--ih-space-2)] m-[0] p-[0] [list-style:none] plugins__used-list">
        {usage.map((assignment) => (
          <li
            className="flex flex-col min-w-[0] plugins__used-entry"
            data-testid="plugin-used-by-entry"
            data-slot={assignment.slot}
            data-patch={assignment.patchName}
            key={assignment.slot}
          >
            <span className="text-[var(--ih-text)] text-[12px] [overflow-wrap:anywhere] plugins__used-patch">
              {assignment.patchName}
            </span>
            <span className="text-[var(--ih-info)] [font-family:var(--ih-mono)] text-[10px] [font-variant-numeric:tabular-nums] plugins__used-meta">
              slot {padSlot(assignment.slot)} · {assignment.familyName}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
