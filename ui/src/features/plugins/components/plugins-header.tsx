import type { ReactElement } from "react";

import type { ControlPluginList } from "../../../api/client";
import { AB_LABEL, cx } from "../../../ui";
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

const BADGE_BASE =
  "inline-flex h-[18px] items-center border bg-[var(--ab-stage)] px-[5px] font-mono text-[10px] tabular-nums whitespace-nowrap";

export function PluginsHeader({
  inventory,
  shown,
  total,
}: PluginsHeaderProps): ReactElement {
  const scanning = inventory?.scanning === true;

  return (
    <header className="flex flex-wrap items-end justify-between gap-[8px] border-b border-[var(--ab-line)] pb-[6px] plugins__head">
      <div className="min-w-[0] max-w-[42rem] plugins__intro">
        <p className={cx("m-0 mb-[2px]", AB_LABEL, "plugins__eyebrow")}>
          Plugins
        </p>
        <h2 className="m-0 text-[13px] font-bold leading-[1.2] text-[var(--ab-text-bright)] plugins__title">
          Installed plugins
        </h2>
        <p className="m-0 mt-[3px] text-[10px] leading-[1.4] text-[var(--ab-muted)] plugins__lede">
          Everything the VST3 scanner found. Search by name, vendor, category or
          bundle path; assignment stays on each patch.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-[4px] max-[560px]:justify-start plugins__status">
        <span
          className={cx(
            BADGE_BASE,
            "border-[var(--ab-line-soft)] text-[var(--ab-muted)] plugins__count",
          )}
          data-testid="plugin-count"
        >
          {inventory === null ? (
            <Skeleton width="6rem" height="0.75rem" />
          ) : (
            pluginCountLabel(shown, total)
          )}
        </span>
        <span
          className={cx(
            BADGE_BASE,
            scanning
              ? "border-[var(--ab-orange)] text-[var(--ab-orange-bright)] plugins__scan--running"
              : "border-[var(--ab-line-soft)] text-[var(--ab-muted)]",
            "plugins__scan",
          )}
          data-testid="plugin-scan-state"
          data-scanning={scanning ? "true" : "false"}
          data-scanned={inventory?.scanned === true ? "true" : "false"}
        >
          {inventory === null ? (
            <Skeleton width="8.5rem" height="0.75rem" />
          ) : (
            scanStateLabel(inventory)
          )}
        </span>
      </div>
    </header>
  );
}
