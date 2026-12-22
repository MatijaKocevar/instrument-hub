import type { ReactElement } from "react";

import { Skeleton } from "../../loading";
import { PairingHeader } from "./pairing-header";

export function PairingSkeleton(): ReactElement {
  return (
    <section
      className="[--pairing-line:var(--ih-border)] [--pairing-card:var(--ih-panel)] [--pairing-muted:var(--ih-muted)] flex flex-col gap-[var(--ih-space-3)] p-[var(--ih-space-3)] [border:1px_solid_var(--pairing-line)] rounded-[var(--ih-radius)] [background:linear-gradient(180deg,_#2d2d2d_0%,_#282828_100%)] shadow-[var(--ih-shadow)] [&_button]:min-h-[44px] [&_button]:min-w-[44px] [&_button]:p-[4px_12px] [&_button]:[border:1px_solid_var(--ih-border-strong)] [&_button]:rounded-[var(--ih-radius)] [&_button]:[background:var(--ih-panel-raised)] [&_button]:text-[var(--ih-text)] [&_button]:[font:inherit] [&_button]:text-[13px] [&_button]:font-medium [&_button]:[touch-action:manipulation] [&_button]:cursor-pointer [&_button:hover:not(:disabled)]:[border-color:var(--ih-accent)] [&_button:hover:not(:disabled)]:[background:var(--ih-panel-hover)] [&_button:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&_button:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&_button:focus-visible]:outline-offset-[1px] [&_button:disabled]:opacity-[0.45] [&_button:disabled]:cursor-default pairing"
      aria-label="Tablet pairing"
      data-testid="pairing"
      aria-busy="true"
    >
      <PairingHeader lanEnabled={false} loading />

      <div
        className="flex items-center gap-[var(--ih-space-2)] flex-wrap pairing__actions"
        aria-hidden="true"
      >
        <Skeleton width="10rem" height="2.75rem" radius="0.75rem" />
        <Skeleton width="14rem" height="1rem" />
      </div>

      <div
        className="grid grid-cols-[auto_minmax(0,_1fr)] gap-[var(--ih-space-4)] items-start max-[640px]:grid-cols-[minmax(0,_1fr)] pairing__body"
        aria-hidden="true"
      >
        <div className="flex flex-col items-center gap-[var(--ih-space-1)] max-[640px]:items-start pairing__qr-column">
          <Skeleton className="w-[min(228px,_52vw)] h-[auto] [aspect-ratio:1] rounded-[var(--ih-radius-sm)] pairing__skeleton-qr" />
          <Skeleton width="9rem" height="0.8rem" />
        </div>

        <div className="flex flex-col gap-[var(--ih-space-2)] min-w-[0] pairing__details">
          <Skeleton width="7rem" height="0.75rem" />
          <Skeleton width="60%" height="3rem" radius="0.4rem" />

          <div className="grid gap-[var(--ih-space-1)] [&_div]:flex [&_div]:justify-between [&_div]:gap-[var(--ih-space-2)] [&_div]:[border-bottom:1px_solid_var(--ih-border)] [&_div]:pb-[3px] pairing__skeleton-meta">
            {[0, 1, 2].map((index) => (
              <div key={index}>
                <Skeleton width="28%" height="0.8rem" />
                <Skeleton width="42%" height="0.8rem" />
              </div>
            ))}
          </div>

          <Skeleton width="10rem" height="2.75rem" radius="0.75rem" />
        </div>
      </div>

      <p
        className="absolute w-[1px] h-[1px] p-[0] -m-[1px] overflow-hidden [clip:rect(0,_0,_0,_0)] whitespace-nowrap [border:0] loading-sr-only"
        role="status"
        data-testid="pairing-loading"
      >
        Reading the pairing state…
      </p>
    </section>
  );
}
