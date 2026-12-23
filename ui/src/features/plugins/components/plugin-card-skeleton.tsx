import type { ReactElement } from "react";

import { Skeleton } from "../../loading";

export function PluginCardSkeleton(): ReactElement {
  return (
    <li
      className="flex min-w-0 flex-col gap-[5px] border border-[var(--ab-line)] bg-[var(--ab-row)] p-[6px_8px] pointer-events-none plugins__card plugins__card--skeleton"
      aria-hidden="true"
    >
      <header className="flex items-start justify-between gap-[8px] plugins__card-head">
        <div className="flex min-w-0 flex-[1] flex-col gap-[3px] plugins__identity">
          <Skeleton width="46%" height="0.75rem" />
          <Skeleton width="28%" height="0.6rem" />
        </div>
        <Skeleton width="4rem" height="1rem" />
      </header>

      <Skeleton width="82%" height="0.65rem" />

      <div className="flex flex-wrap gap-x-[10px] gap-y-[3px] plugins__skeleton-meta">
        {[0, 1, 2].map((index) => (
          <Skeleton key={index} width="4.5rem" height="0.7rem" />
        ))}
      </div>

      <Skeleton width="64%" height="0.65rem" />
    </li>
  );
}
