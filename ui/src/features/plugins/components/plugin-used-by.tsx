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
        className="m-0 text-[10px] text-[var(--ab-dim)] plugins__unused"
        data-testid="plugin-unused"
      >
        Not assigned to a patch.
      </p>
    );
  }

  return (
    <div
      className="flex flex-wrap items-baseline gap-x-[8px] gap-y-[2px] border-t border-[var(--ab-line)] pt-[4px] plugins__used"
      data-testid="plugin-used-by"
      data-count={usage.length}
    >
      <span className="text-[9px] font-bold uppercase tracking-[0.06em] text-[var(--ab-orange)] plugins__used-label">
        Used by
      </span>
      <ul className="m-0 flex flex-wrap gap-x-[8px] gap-y-[2px] p-0 [list-style:none] plugins__used-list">
        {usage.map((assignment) => (
          <li
            className="flex min-w-0 items-baseline gap-[4px] plugins__used-entry"
            data-testid="plugin-used-by-entry"
            data-slot={assignment.slot}
            data-patch={assignment.patchName}
            key={assignment.slot}
          >
            <span className="text-[10px] text-[var(--ab-text)] [overflow-wrap:anywhere] plugins__used-patch">
              {assignment.patchName}
            </span>
            <span className="font-mono text-[9px] tabular-nums text-[var(--ab-muted)] plugins__used-meta">
              slot {padSlot(assignment.slot)} · {assignment.familyName}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
