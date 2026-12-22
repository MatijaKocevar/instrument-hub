import type { ReactElement } from "react";

import { Skeleton } from "../../loading";

export function InsertChainSkeleton(): ReactElement {
  return (
    <>
      <ol
        className="flex flex-none gap-[var(--ih-space-2)] m-[0] p-[0] [list-style:none] instrument__inserts"
        data-testid="fx-loading"
        aria-busy="true"
      >
        {[0, 1].map((index) => (
          <li
            className="flex flex-[0_0_264px] w-[264px] min-h-[172px] flex-col gap-[var(--ih-space-1)] p-[10px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] [background:var(--ih-panel-raised)] shadow-[var(--ih-shadow)] max-[720px]:basis-[240px] max-[720px]:w-[240px] [.stage\_\_instrument_&]:min-h-[150px] max-[900px]:[.stage\_\_instrument_&]:min-h-[172px] instrument__insert pointer-events-none instrument__insert--skeleton"
            key={index}
            aria-hidden="true"
          >
            <div className="flex items-center gap-[var(--ih-space-1)] min-w-[0] instrument__insert-head">
              <Skeleton width="1.2rem" height="0.8rem" />
              <Skeleton width="5rem" height="0.8rem" />
              <Skeleton width="3.5rem" height="0.8rem" />
            </div>
            <Skeleton width="70%" height="0.9rem" />
            <div className="flex flex-wrap gap-[var(--ih-space-1)_var(--ih-space-2)] instrument__insert-meta">
              <Skeleton width="3.5rem" height="0.7rem" />
              <Skeleton width="3rem" height="0.7rem" />
            </div>
            <Skeleton width="100%" height="2rem" radius="6px" />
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
