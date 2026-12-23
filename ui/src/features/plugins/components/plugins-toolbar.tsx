import type { ReactElement } from "react";

import { AB_BUTTON, AB_BUTTON_GHOST, AB_INPUT, cx } from "../../../ui";
import { Spinner } from "../../loading";

interface PluginsToolbarProps {
  readonly search: string;
  readonly busy: boolean;
  readonly scanning: boolean;
  readonly onSearch: (value: string) => void;
  readonly onClear: () => void;
  readonly onRescan?: (() => void) | undefined;
}

export function PluginsToolbar({
  search,
  busy,
  scanning,
  onSearch,
  onClear,
  onRescan,
}: PluginsToolbarProps): ReactElement {
  return (
    <div
      className="flex flex-wrap items-center gap-[4px] border border-[var(--ab-line)] bg-[var(--ab-row)] p-[4px] plugins__toolbar"
      role="search"
    >
      <label
        className="flex min-w-[0] flex-[1_1_14rem] items-center max-[560px]:basis-full plugins__search"
        htmlFor="plugin-search-input"
      >
        <span className="sr-only plugins__search-label">Search</span>
        <input
          id="plugin-search-input"
          className={cx(AB_INPUT, "w-full plugins__search-input")}
          type="search"
          data-testid="plugin-search"
          data-help="Filter installed plug-ins by name, vendor, category or path."
          placeholder="Name, vendor, category or path"
          autoComplete="off"
          spellCheck={false}
          value={search}
          onChange={(event) => {
            onSearch(event.currentTarget.value);
          }}
        />
      </label>

      {search.length > 0 ? (
        <button
          className={cx(
            AB_BUTTON,
            AB_BUTTON_GHOST,
            "text-[var(--ab-orange-bright)] plugins__button plugins__button--ghost",
          )}
          type="button"
          data-testid="plugin-search-clear"
          data-help="Clear the plug-in search filter."
          onClick={onClear}
        >
          Clear
        </button>
      ) : null}

      <button
        className={cx(AB_BUTTON, "plugins__button")}
        type="button"
        data-testid="plugin-rescan"
        data-help="Scan the VST3 folders again for installed plug-ins."
        data-busy={busy ? "true" : "false"}
        data-scanning={scanning ? "true" : "false"}
        disabled={busy || scanning || onRescan === undefined}
        onClick={() => {
          onRescan?.();
        }}
      >
        {busy || scanning ? (
          <Spinner
            label={scanning ? "Scanning plug-ins" : "Reloading plug-ins"}
          />
        ) : null}
        {scanning ? "Scanning…" : "Rescan"}
      </button>
    </div>
  );
}
