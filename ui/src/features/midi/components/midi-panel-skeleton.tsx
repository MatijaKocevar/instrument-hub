import type { ReactElement } from "react";

import { Skeleton } from "../../loading";

function MidiRowSkeleton(): ReactElement {
  return (
    <li
      className="grid grid-cols-[minmax(0,_1fr)_auto] items-center gap-[2px_8px] border border-[var(--ab-line)] border-l-[3px] border-l-[var(--ab-line)] bg-[var(--ab-stage)] px-[8px] py-[5px] max-[640px]:grid-cols-[1fr] midi__input pointer-events-none midi__input--skeleton"
      aria-hidden="true"
    >
      <div className="flex min-w-0 items-start gap-[6px] midi__input-label">
        <Skeleton width="0.9rem" height="0.9rem" radius="0" />
        <div className="flex min-w-0 flex-[1] flex-col gap-[3px] midi__skeleton-main">
          <Skeleton width="48%" height="0.65rem" radius="0" />
          <div className="flex gap-[4px] midi__skeleton-meta">
            <Skeleton width="3.5rem" height="0.5rem" radius="0" />
            <Skeleton width="2.5rem" height="0.5rem" radius="0" />
          </div>
        </div>
      </div>
      <Skeleton width="4rem" height="0.85rem" radius="0" />
    </li>
  );
}

export function MidiPanelSkeleton(): ReactElement {
  return (
    <section
      className="flex min-w-0 flex-col gap-[8px] bg-[var(--ab-row)] p-0 text-[var(--ab-text)] midi"
      aria-label="MIDI inputs"
      aria-busy="true"
      data-testid="midi-panel"
      data-loading="true"
    >
      <header className="flex flex-wrap items-center justify-between gap-[6px_8px] border-b border-[var(--ab-line)] pb-[6px] midi__head">
        <div>
          <p className="m-0 mb-[1px] text-[9px] font-bold uppercase tracking-[0.1em] text-[var(--ab-muted)] midi__eyebrow">
            Controllers
          </p>
          <h2 className="m-0 text-[13px] font-bold leading-[1.2] text-[var(--ab-text-bright)] midi__title">
            MIDI
          </h2>
        </div>
        <Skeleton width="7rem" height="20px" radius="0" />
      </header>

      <ul
        className="m-0 grid list-none gap-[2px] p-0 midi__inputs"
        aria-hidden="true"
      >
        {[0, 1, 2].map((index) => (
          <MidiRowSkeleton key={index} />
        ))}
      </ul>

      <p
        className="absolute m-[-1px] h-[1px] w-[1px] overflow-hidden whitespace-nowrap border-0 p-0 [clip:rect(0,_0,_0,_0)] loading-sr-only"
        role="status"
        data-testid="midi-loading"
      >
        Reading the MIDI inputs…
      </p>
    </section>
  );
}
