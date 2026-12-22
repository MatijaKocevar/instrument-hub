import type { ReactElement } from "react";

import { Skeleton } from "../../loading";

export function PluginCardSkeleton(): ReactElement {
  return (
    <li
      className="flex flex-col gap-[var(--ih-space-2)] min-w-[0] p-[var(--ih-space-2)] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] [background:var(--ih-panel-gradient)] shadow-[var(--ih-shadow)] plugins__card min-h-[12rem] pointer-events-none plugins__card--skeleton"
      aria-hidden="true"
    >
      <header className="flex items-start justify-between gap-[var(--ih-space-2)] pb-[5px] [border-bottom:1px_solid_var(--ih-border)] plugins__card-head">
        <div className="min-w-[0] plugins__identity">
          <Skeleton width="62%" height="1rem" />
          <Skeleton width="38%" height="0.75rem" />
        </div>
        <Skeleton width="4rem" height="1.4rem" radius="999px" />
      </header>

      <Skeleton width="100%" height="0.75rem" />
      <Skeleton width="72%" height="0.75rem" />

      <div className="grid grid-cols-[repeat(auto-fit,_minmax(5rem,_1fr))] gap-[var(--ih-space-1)_var(--ih-space-2)] [&_div]:flex [&_div]:flex-col [&_div]:gap-[2px] plugins__skeleton-meta">
        {[0, 1, 2].map((index) => (
          <div key={index}>
            <Skeleton width="55%" height="0.65rem" />
            <Skeleton width="80%" height="0.8rem" />
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-[3px] plugins__skeleton-path">
        <Skeleton width="28%" height="0.65rem" />
        <Skeleton width="100%" height="0.75rem" />
      </div>

      <Skeleton width="55%" height="1rem" />
    </li>
  );
}
