import type { ReactElement } from "react";

import { Skeleton } from "../../loading";

export function InsertChainSkeleton(): ReactElement {
  return (
    <>
      <ol
        className="flex flex-none gap-[2px] m-[0] p-[0] [list-style:none] instrument__inserts"
        data-testid="fx-loading"
        aria-busy="true"
      >
        {[0, 1].map((index) => (
          <li
            className="flex flex-none w-[264px] h-full min-h-0 flex-col [border:1px_solid_var(--ab-line)] [background:var(--ih-panel-raised)] max-[720px]:basis-[240px] max-[720px]:w-[240px] instrument__insert pointer-events-none instrument__insert--skeleton"
            key={index}
            aria-hidden="true"
          >
            <div className="flex h-[22px] flex-none items-center gap-[4px] px-[6px] [border-bottom:1px_solid_var(--ab-line)] [background:var(--ab-stage)] instrument__insert-head">
              <Skeleton width="1rem" height="0.5rem" radius={0} />
              <Skeleton width="4rem" height="0.5rem" radius={0} />
              <Skeleton width="2.5rem" height="0.5rem" radius={0} />
            </div>
            <div className="flex flex-col gap-[4px] p-[6px] instrument__insert-meta">
              <Skeleton width="70%" height="0.5rem" radius={0} />
              <Skeleton width="50%" height="0.5rem" radius={0} />
              <Skeleton width="100%" height="1.25rem" radius={0} />
            </div>
          </li>
        ))}
      </ol>
      <p
        className="absolute w-[1px] h-[1px] p-[0] -m-[1px] overflow-hidden [clip:rect(0,_0,_0,_0)] whitespace-nowrap [border:0] loading-sr-only"
        role="status"
      >
        Loading the insert chain…
      </p>
    </>
  );
}
