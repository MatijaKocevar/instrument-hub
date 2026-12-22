import { useEffect, useState, type ReactElement } from "react";

import type { ControlPluginList } from "../../api/client";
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
      className="flex flex-col gap-[var(--ih-space-3)] min-w-[0] p-[0] [border:0] rounded-[0] [background:transparent] text-[var(--ih-text)] plugins"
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
          className="flex items-center justify-between gap-[var(--ih-space-2)] min-h-[4rem] p-[var(--ih-space-2)] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] [background:var(--ih-panel)] text-[var(--ih-muted)] text-[13px] [&_span]:min-w-[0] [&_span]:[overflow-wrap:anywhere] plugins__unavailable"
          data-testid="plugin-unavailable"
          role="status"
        >
          <span>Plug-in scan unavailable.</span>
          {onReload === undefined ? null : (
            <button
              className="[&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:outline-offset-[1px] inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-[var(--ih-space-1)] p-[4px_10px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] [background:var(--ih-panel-raised)] text-[var(--ih-text)] [font:inherit] text-[13px] cursor-pointer [touch-action:manipulation] [&:hover:not(:disabled)]:[border-color:var(--ih-border-strong)] [&:hover:not(:disabled)]:[background:var(--ih-panel-hover)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:disabled]:opacity-[0.45] [&:disabled]:cursor-not-allowed plugins__button min-h-[36px] p-[2px_8px] text-[12px] plugins__button--small"
              type="button"
              data-testid="plugin-retry"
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
        className="m-[0] text-[var(--ih-dim)] text-[13px] leading-[1.45] plugins__note"
        data-testid="plugins-note"
      >
        This page only reads the scan. “Used by” counts patches whose instrument
        source is this plug-in; to change a patch's instrument or insert an
        effect, open that patch on the Instrument page.
      </p>
    </section>
  );
}
