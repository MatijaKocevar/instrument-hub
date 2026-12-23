import type { ReactElement } from "react";

import { Skeleton } from "../../loading";

const CARD_CLASS =
  "flex flex-none w-[264px] h-full min-h-0 flex-col [border:1px_solid_var(--ab-line)] [background:var(--ih-panel-raised)] max-[720px]:basis-[240px] max-[720px]:w-[240px] instrument__insert pointer-events-none instrument__insert--skeleton";

function CardSkeleton(): ReactElement {
  return (
    <li className={CARD_CLASS} aria-hidden="true">
      <div className="flex h-[22px] flex-none items-center gap-[4px] px-[6px] [border-bottom:1px_solid_var(--ab-line)] [background:var(--ab-stage)] instrument__insert-head">
        <Skeleton width="1rem" height="0.5rem" radius={0} />
        <Skeleton width="4rem" height="0.5rem" radius={0} />
      </div>
      <div className="flex flex-col gap-[4px] p-[6px]">
        <Skeleton width="70%" height="0.5rem" radius={0} />
        <Skeleton width="50%" height="0.5rem" radius={0} />
        <Skeleton width="100%" height="1.25rem" radius={0} />
      </div>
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
      <div className="flex flex-auto items-stretch gap-[2px] min-w-[0] min-h-[0] h-full overflow-x-auto max-[900px]:min-h-[172px] instrument__chain-row">
        <ol className="flex flex-none gap-[2px] m-[0] p-[0] [list-style:none]">
          <CardSkeleton />
          <CardSkeleton />
        </ol>
        <div className={CARD_CLASS} aria-hidden="true">
          <div className="flex h-[22px] flex-none items-center px-[6px] [border-bottom:1px_solid_var(--ab-line)] [background:var(--ab-stage)]">
            <Skeleton width="4rem" height="0.5rem" radius={0} />
          </div>
          <div className="flex flex-col gap-[4px] p-[6px]">
            <Skeleton width="100%" height="1.25rem" radius={0} />
            <Skeleton width="100%" height="1.25rem" radius={0} />
            <Skeleton width="100%" height="1.25rem" radius={0} />
          </div>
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
