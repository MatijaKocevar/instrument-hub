import type { ReactElement } from "react";

import { Skeleton } from "../../loading";
import { PairingHeader } from "./pairing-header";

export function PairingSkeleton(): ReactElement {
  return (
    <section
      className="flex min-w-[0] flex-col border border-[var(--ab-line)] bg-[var(--ab-row)] [--pairing-line:var(--ab-line)] [--pairing-card:var(--ab-row)] [--pairing-muted:var(--ab-muted)] pairing"
      aria-label="Tablet pairing"
      data-testid="pairing"
      aria-busy="true"
    >
      <PairingHeader lanEnabled={false} loading />

      <div
        className="flex flex-wrap items-center gap-[6px] p-[8px] pairing__actions"
        aria-hidden="true"
      >
        <Skeleton width="8rem" height="1.375rem" />
        <Skeleton width="12rem" height="0.75rem" />
      </div>

      <div
        className="grid grid-cols-[auto_minmax(0,_1fr)] items-start gap-[12px] px-[8px] pb-[8px] max-[640px]:grid-cols-[minmax(0,_1fr)] pairing__body"
        aria-hidden="true"
      >
        <div className="flex flex-col items-center gap-[4px] max-[640px]:items-start pairing__qr-column">
          <Skeleton className="!rounded-none h-[180px] w-[min(180px,_52vw)] pairing__skeleton-qr" />
          <Skeleton width="9rem" height="0.7rem" />
        </div>

        <div className="flex min-w-[0] flex-col gap-[6px] pairing__details">
          <Skeleton width="6rem" height="0.65rem" />
          <Skeleton width="60%" height="1.375rem" />

          <div className="grid gap-[4px] [&>div]:flex [&>div]:justify-between [&>div]:gap-[8px] [&>div]:border-b [&>div]:border-[var(--ab-line)] [&>div]:pb-[3px] pairing__skeleton-meta">
            {[0, 1, 2].map((index) => (
              <div key={index}>
                <Skeleton width="28%" height="0.7rem" />
                <Skeleton width="42%" height="0.7rem" />
              </div>
            ))}
          </div>

          <Skeleton width="8rem" height="1.375rem" />
        </div>
      </div>

      <p
        className="absolute -m-[1px] h-[1px] w-[1px] overflow-hidden whitespace-nowrap border-0 p-0 [clip:rect(0,_0,_0,_0)] loading-sr-only"
        role="status"
        data-testid="pairing-loading"
      >
        Reading the pairing state…
      </p>
    </section>
  );
}
