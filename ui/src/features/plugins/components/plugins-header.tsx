import type { ReactElement } from "react";

import type { ControlPluginList } from "../../../api/client";
import { Skeleton } from "../../loading";
import { formatScanTime, pluginCountLabel } from "../utils/model";

interface PluginsHeaderProps {
  readonly inventory: ControlPluginList | null;
  readonly shown: number;
  readonly total: number;
}

function scanStateLabel(inventory: ControlPluginList | null): string {
  if (inventory === null) return "Reading the inventory";

  if (inventory.scanning) return "Scanning…";

  if (!inventory.scanned) return "No scan has run yet";

  return `Last scan ${formatScanTime(inventory.lastScanMs)}`;
}

export function PluginsHeader({
  inventory,
  shown,
  total,
}: PluginsHeaderProps): ReactElement {
  const scanning = inventory?.scanning === true;

  return (
    <header className="flex flex-wrap items-start justify-between gap-[var(--ih-space-2)] pb-[var(--ih-space-3)] [border-bottom:1px_solid_var(--ih-border)] plugins__head">
      <div className="min-w-[0] max-w-[42rem] plugins__intro">
        <p className="m-[0_0_2px] text-[var(--ih-muted)] text-[12px] font-bold tracking-[0.12em] uppercase plugins__eyebrow">
          Plugins
        </p>
        <h2 className="m-[0] text-[var(--ih-text-bright)] text-[18px] font-semibold leading-[1.2] plugins__title">
          Installed plugins
        </h2>
        <p className="m-[var(--ih-space-1)_0_0] text-[var(--ih-muted)] text-[13px] plugins__lede">
          Everything the VST3 scanner found. Search by name, vendor, category or
          bundle path; assignment stays on each patch.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-[var(--ih-space-1)] max-[560px]:justify-start plugins__status">
        <span
          className="inline-flex items-center min-h-[24px] p-[2px_6px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-panel)] text-[var(--ih-muted)] [font-family:var(--ih-mono)] text-[11px] [font-variant-numeric:tabular-nums] whitespace-nowrap plugins__count"
          data-testid="plugin-count"
        >
          {inventory === null ? (
            <Skeleton width="6.5rem" height="0.95rem" />
          ) : (
            pluginCountLabel(shown, total)
          )}
        </span>
        <span
          className={`inline-flex items-center min-h-[24px] p-[2px_6px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-panel)] text-[var(--ih-muted)] [font-family:var(--ih-mono)] text-[11px] [font-variant-numeric:tabular-nums] whitespace-nowrap plugins__scan${scanning ? " [border-color:var(--ih-warning)] text-[var(--ih-warning)] plugins__scan--running" : ""}`}
          data-testid="plugin-scan-state"
          data-scanning={scanning ? "true" : "false"}
          data-scanned={inventory?.scanned === true ? "true" : "false"}
        >
          {inventory === null ? (
            <Skeleton width="9rem" height="0.95rem" />
          ) : (
            scanStateLabel(inventory)
          )}
        </span>
      </div>
    </header>
  );
}
