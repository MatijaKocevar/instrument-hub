import { useEffect, useState, type ReactElement } from "react";

import type { ControlPluginList } from "../../api/client";
import { AB_BUTTON, cx } from "../../ui";
import { filterPlugins, type PluginAssignment } from "./utils/model";
import { PluginList } from "./components/plugin-list";
import { PluginsHeader } from "./components/plugins-header";
import { PluginsToolbar } from "./components/plugins-toolbar";

const SCAN_POLL_MS = 400;

const MAX_SCAN_POLLS = 150;

export interface PluginsPageProps {
  readonly inventory: ControlPluginList | null;
  readonly assignments?: readonly PluginAssignment[];
  readonly unavailable?: boolean;
  readonly busy?: boolean;
  readonly initialSearch?: string;
  readonly onRescan?: () => void;
  readonly onReload?: () => void;
}

export function PluginsPage({
  inventory,
  assignments = [],
  unavailable = false,
  busy = false,
  initialSearch = "",
  onRescan,
  onReload,
}: PluginsPageProps): ReactElement {
  const [search, setSearch] = useState(initialSearch);
  const [scanPolls, setScanPolls] = useState(0);

  const scanning = inventory?.scanning === true;
  const all = inventory?.plugins ?? [];
  const shown = filterPlugins(all, search);
  const total = inventory?.total ?? all.length;

  useEffect(() => {
    if (
      !scanning ||
      busy ||
      onReload === undefined ||
      scanPolls >= MAX_SCAN_POLLS
    )
      return undefined;

    const timer = setTimeout(() => {
      setScanPolls((count) => count + 1);
      onReload();
    }, SCAN_POLL_MS);

    return () => {
      clearTimeout(timer);
    };
  }, [scanning, busy, scanPolls, onReload]);

  const rescan = (): void => {
    setScanPolls(0);
    onRescan?.();
  };

  return (
    <section
      className="flex min-w-[0] flex-col gap-[6px] border-0 bg-transparent p-[8px] text-[var(--ab-text)] plugins"
      data-testid="plugins-page"
      data-count={shown.length}
      data-total={total}
      data-scanning={scanning ? "true" : "false"}
      data-scanned={inventory?.scanned === true ? "true" : "false"}
      aria-busy={busy || scanning ? "true" : "false"}
    >
      <PluginsHeader inventory={inventory} shown={shown.length} total={total} />

      <PluginsToolbar
        search={search}
        busy={busy}
        scanning={scanning}
        onSearch={setSearch}
        onClear={() => {
          setSearch("");
        }}
        onRescan={rescan}
      />

      {inventory === null && unavailable ? (
        <div
          className="flex min-h-[2.5rem] items-center justify-between gap-[6px] border border-[var(--ab-line)] bg-[var(--ab-row)] px-[8px] py-[6px] text-[10px] text-[var(--ab-muted)] [&_span]:min-w-[0] [&_span]:[overflow-wrap:anywhere] plugins__unavailable"
          data-testid="plugin-unavailable"
          role="status"
        >
          <span>Plug-in scan unavailable.</span>
          {onReload === undefined ? null : (
            <button
              className={cx(
                AB_BUTTON,
                "plugins__button plugins__button--small",
              )}
              type="button"
              data-testid="plugin-retry"
              data-help="Reload the plug-in inventory from the engine."
              onClick={onReload}
            >
              Retry
            </button>
          )}
        </div>
      ) : (
        <PluginList
          loading={inventory === null}
          plugins={shown}
          search={search}
          assignments={assignments}
        />
      )}

      <p
        className="m-0 text-[10px] leading-[1.4] text-[var(--ab-dim)] plugins__note"
        data-testid="plugins-note"
      >
        This page only reads the scan. “Used by” counts patches whose instrument
        source is this plug-in; to change a patch's instrument or insert an
        effect, open that patch on the Instrument page.
      </p>
    </section>
  );
}
