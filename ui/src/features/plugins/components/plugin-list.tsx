import type { ReactElement } from "react";

import type { ControlPlugin } from "../../../api/client";
import type { PluginAssignment } from "../utils/model";
import { PluginCard } from "./plugin-card";
import { PluginCardSkeleton } from "./plugin-card-skeleton";

const SKELETON_CARDS = 4;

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
          className="m-0 flex list-none flex-col gap-[4px] p-0 plugins__list"
          aria-hidden="true"
        >
          {Array.from({ length: SKELETON_CARDS }, (_, index) => (
            <PluginCardSkeleton key={index} />
          ))}
        </ol>
        <p
          className="absolute -m-[1px] h-[1px] w-[1px] overflow-hidden whitespace-nowrap border-0 p-0 [clip:rect(0,_0,_0,_0)] loading-sr-only"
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
        className="m-0 border border-[var(--ab-line)] bg-[var(--ab-row)] p-[8px] text-[10px] text-[var(--ab-muted)] [&_strong]:text-[var(--ab-text-bright)] plugins__empty"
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
      className="m-0 flex list-none flex-col gap-[4px] p-0 plugins__list"
      data-testid="plugin-list"
    >
      {plugins.map((plugin) => (
        <PluginCard key={plugin.id} plugin={plugin} assignments={assignments} />
      ))}
    </ol>
  );
}
