import type { ReactElement } from "react";

import type { ControlPlugin } from "../../../api/client";
import type { PluginAssignment } from "../utils/model";
import { PluginCard } from "./plugin-card";
import { PluginCardSkeleton } from "./plugin-card-skeleton";

const SKELETON_CARDS = 6;

interface PluginListProps {
  readonly loading: boolean;
  readonly plugins: readonly ControlPlugin[];
  readonly search: string;
  readonly assignments: readonly PluginAssignment[];
}

export function PluginList({
  loading,
  plugins,
  search,
  assignments,
}: PluginListProps): ReactElement {
  if (loading) {
    return (
      <div
        className="flex flex-col plugins__loading"
        data-testid="plugin-loading"
        aria-busy="true"
      >
        <ol
          className="grid grid-cols-[repeat(auto-fill,_minmax(min(100%,_24rem),_1fr))] gap-[var(--ih-space-2)] m-[0] p-[0] [list-style:none] plugins__list"
          aria-hidden="true"
        >
          {Array.from({ length: SKELETON_CARDS }, (_, index) => (
            <PluginCardSkeleton key={index} />
          ))}
        </ol>
        <p
          className="absolute w-[1px] h-[1px] p-[0] -m-[1px] overflow-hidden [clip:rect(0,_0,_0,_0)] whitespace-nowrap [border:0] loading-sr-only"
          role="status"
        >
          Reading the VST3 folders…
        </p>
      </div>
    );
  }

  if (plugins.length === 0) {
    return (
      <div
        className="m-[0] p-[var(--ih-space-3)] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] [background:var(--ih-panel)] text-[var(--ih-muted)] text-[13px] [&_strong]:text-[var(--ih-text-bright)] plugins__empty"
        data-testid="plugin-empty"
      >
        {search.length > 0 ? (
          <span>
            No plug-ins match <strong>{search}</strong>.
          </span>
        ) : (
          <span>
            No VST3 plug-ins were found. Check that the VST3 folders are
            installed, then rescan.
          </span>
        )}
      </div>
    );
  }

  return (
    <ol
      className="grid grid-cols-[repeat(auto-fill,_minmax(min(100%,_24rem),_1fr))] gap-[var(--ih-space-2)] m-[0] p-[0] [list-style:none] plugins__list"
      data-testid="plugin-list"
    >
      {plugins.map((plugin) => (
        <PluginCard key={plugin.id} plugin={plugin} assignments={assignments} />
      ))}
    </ol>
  );
}
