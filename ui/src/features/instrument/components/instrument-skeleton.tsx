import type { ReactElement } from "react";

import { Skeleton } from "../../loading";

const CARD_CLASS =
  "flex flex-none w-[288px] h-full min-h-0 flex-col gap-[var(--ih-space-1)] p-[10px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] [background:var(--ih-panel-raised)] shadow-[var(--ih-shadow)] max-[720px]:basis-[240px] max-[720px]:w-[240px]  instrument__insert pointer-events-none instrument__insert--skeleton";

function CardSkeleton(): ReactElement {
  return (
    <li className={CARD_CLASS} aria-hidden="true">
      <div className="flex items-center gap-[var(--ih-space-1)] min-w-[0]">
        <Skeleton width="1.4rem" height="0.8rem" />
        <Skeleton width="5rem" height="0.8rem" />
      </div>
      <Skeleton width="70%" height="0.9rem" />
      <div className="flex gap-[var(--ih-space-2)]">
        <Skeleton width="3.5rem" height="0.7rem" />
        <Skeleton width="3rem" height="0.7rem" />
      </div>
      <Skeleton width="100%" height="2rem" radius="6px" />
    </li>
  );
}

export function InstrumentSkeleton({
  following,
}: {
  readonly following: boolean;
}): ReactElement {
  return (
    <section
      className="flex flex-auto flex-col min-w-[0] min-h-[0] max-[900px]:flex-none [.stage\_\_instrument_&]:min-h-[0] [.stage\_\_instrument_&]:overflow-hidden max-[900px]:[.stage\_\_instrument_&]:overflow-visible instrument"
      data-testid="instrument-page"
      data-slot={-1}
      data-following={following ? "true" : "false"}
      aria-busy="true"
    >
      <div className="flex flex-auto items-stretch gap-[var(--ih-space-2)] min-w-[0] min-h-[0] h-full overflow-x-auto pb-[var(--ih-space-1)] max-[900px]:min-h-[172px] instrument__chain-row">
        <ol className="flex flex-none gap-[var(--ih-space-2)] m-[0] p-[0] [list-style:none]">
          <CardSkeleton />
          <CardSkeleton />
        </ol>
        <div className={CARD_CLASS} aria-hidden="true">
          <Skeleton width="5rem" height="0.8rem" />
          <Skeleton width="100%" height="2.5rem" radius="6px" />
          <Skeleton width="100%" height="2.75rem" radius="6px" />
        </div>
      </div>
      <p
        className="absolute w-[1px] h-[1px] p-[0] -m-[1px] overflow-hidden [clip:rect(0,_0,_0,_0)] whitespace-nowrap [border:0] loading-sr-only"
        role="status"
      >
        Loading the instrument…
      </p>
    </section>
  );
}
