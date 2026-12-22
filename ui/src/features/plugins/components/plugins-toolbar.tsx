import type { ReactElement } from "react";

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
      className="flex flex-wrap items-end gap-[var(--ih-space-2)] p-[var(--ih-space-2)] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] [background:var(--ih-panel)] plugins__toolbar"
      role="search"
    >
      <label
        className="flex flex-[1_1_16rem] flex-col gap-[2px] min-w-[0] max-[560px]:basis-[100%] plugins__search"
        htmlFor="plugin-search-input"
      >
        <span className="text-[var(--ih-muted)] text-[11px] tracking-[0.08em] uppercase plugins__search-label">
          Search
        </span>
        <input
          id="plugin-search-input"
          className="w-[100%] min-h-[44px] p-[4px_8px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] [background:var(--ih-inset)] text-[var(--ih-text-bright)] [font:inherit] text-[13px] [&::placeholder]:text-[var(--ih-dim)] [&:focus-visible]:[border-color:var(--ih-accent)] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:outline-offset-[1px] plugins__search-input"
          type="search"
          data-testid="plugin-search"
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
          className="[&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:outline-offset-[1px] inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-[var(--ih-space-1)] p-[4px_10px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] [background:var(--ih-panel-raised)] text-[var(--ih-text)] [font:inherit] text-[13px] cursor-pointer [touch-action:manipulation] [&:hover:not(:disabled)]:[border-color:var(--ih-border-strong)] [&:hover:not(:disabled)]:[background:var(--ih-panel-hover)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:disabled]:opacity-[0.45] [&:disabled]:cursor-not-allowed plugins__button [background:transparent] text-[var(--ih-accent-bright)] plugins__button--ghost"
          type="button"
          data-testid="plugin-search-clear"
          onClick={onClear}
        >
          Clear
        </button>
      ) : null}

      <button
        className="[&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:outline-offset-[1px] inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-[var(--ih-space-1)] p-[4px_10px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] [background:var(--ih-panel-raised)] text-[var(--ih-text)] [font:inherit] text-[13px] cursor-pointer [touch-action:manipulation] [&:hover:not(:disabled)]:[border-color:var(--ih-border-strong)] [&:hover:not(:disabled)]:[background:var(--ih-panel-hover)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:disabled]:opacity-[0.45] [&:disabled]:cursor-not-allowed plugins__button"
        type="button"
        data-testid="plugin-rescan"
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
