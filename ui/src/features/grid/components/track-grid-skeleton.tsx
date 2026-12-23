import type { ReactElement } from "react";

import { Skeleton } from "../../loading";

const TRACK_COLUMNS = 8;

const COLUMN_CLASS =
  "grid grid-rows-[auto_auto_minmax(0,1fr)] [&.master-track]:flex-[0_0_160px] [&.master-track]:w-[160px] max-[1100px]:[&.master-track]:flex-[0_0_150px] max-[1100px]:[&.master-track]:w-[150px] min-w-[0] min-h-[0] h-[100%] overflow-hidden [border:1px_solid_var(--ab-line)] rounded-[0] [background:var(--ab-row)] track-grid__column pointer-events-none";

function TrackColumnSkeleton({ index }: { index: number }): ReactElement {
  return (
    <section
      className={COLUMN_CLASS}
      data-track-index={index}
      aria-hidden="true"
    >
      <div className="flex flex-col gap-[4px] px-[5px] py-[4px] [background:var(--ab-stage)] track-grid__skeleton-track">
        <Skeleton width="34%" height="0.45rem" />
        <Skeleton width="78%" height="0.65rem" />
      </div>
      <div className="flex flex-col gap-[4px] p-[5px] [border-top:1px_solid_var(--ab-line)] [border-bottom:1px_solid_var(--ab-line)] [background:var(--ab-row)]">
        <Skeleton width="62%" height="0.55rem" />
        <Skeleton width="100%" height="0.35rem" />
        <Skeleton width="100%" height="0.35rem" />
      </div>
      <div className="flex items-center justify-center p-[8px_6px] track-grid__skeleton-volume">
        <Skeleton width="5px" height="70%" radius="0" />
      </div>
    </section>
  );
}

export function MasterTrackSkeleton(): ReactElement {
  return (
    <section
      className={`${COLUMN_CLASS} master-track master-track--skeleton`}
      aria-hidden="true"
    >
      <div className="flex flex-col gap-[4px] px-[5px] py-[4px] [background:var(--ab-lime)]">
        <Skeleton width="40%" height="0.65rem" />
        <Skeleton width="70%" height="0.55rem" />
      </div>
      <div className="flex flex-col gap-[4px] p-[5px] [border-top:1px_solid_var(--ab-line)] [border-bottom:1px_solid_var(--ab-line)] [background:var(--ab-row)]">
        <Skeleton width="58%" height="0.55rem" />
        <Skeleton width="100%" height="0.35rem" />
        <Skeleton width="100%" height="0.35rem" />
      </div>
      <div className="flex items-center justify-center p-[8px_6px] track-grid__skeleton-volume">
        <Skeleton width="5px" height="70%" radius="0" />
      </div>
    </section>
  );
}

export function TrackGridSkeleton(): ReactElement {
  return (
    <div
      className="flex-[1_1_0] min-w-[0] min-h-[0] h-[100%] overflow-x-auto overflow-y-hidden pb-[1px] [overscroll-behavior-x:contain] [scrollbar-width:thin] [-webkit-overflow-scrolling:touch] max-[900px]:[scroll-snap-type:x_proximity] grid__scroll"
      data-testid="grid-skeleton"
      aria-busy="true"
    >
      <div
        className="grid grid-cols-[repeat(8,_minmax(0,_1fr))] gap-[2px] min-w-[0] h-[100%] max-[900px]:grid-cols-[repeat(8,_minmax(7rem,_7rem))] max-[900px]:min-w-[max-content] track-grid__table track-grid__table--skeleton"
        aria-hidden="true"
      >
        {Array.from({ length: TRACK_COLUMNS }, (_, index) => (
          <TrackColumnSkeleton key={index} index={index} />
        ))}
      </div>
      <p
        className="absolute w-[1px] h-[1px] p-[0] -m-[1px] overflow-hidden [clip:rect(0,_0,_0,_0)] whitespace-nowrap [border:0] loading-sr-only"
        role="status"
      >
        Loading tracks…
      </p>
    </div>
  );
}
