import type { ReactElement } from "react";

import { Skeleton } from "../../loading";

function MidiRowSkeleton(): ReactElement {
  return (
    <li
      className="grid grid-cols-[minmax(0,_1fr)_auto] gap-[2px_var(--ih-space-2)] items-center [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] p-[5px_8px] [background:var(--ih-panel-gradient)] shadow-[var(--ih-shadow)] max-[640px]:grid-cols-[1fr] midi__input pointer-events-none midi__input--skeleton"
      aria-hidden="true"
    >
      <div className="[.midi\_\_input--inert_&]:cursor-default flex items-start gap-[var(--ih-space-2)] min-w-[0] [&_input]:w-[18px] [&_input]:h-[18px] [&_input]:mt-[1px] [&_input]:[accent-color:var(--ih-success)] [&_input]:[touch-action:manipulation] midi__input-label">
        <Skeleton width="1.1rem" height="1.1rem" radius="0.25rem" />
        <div className="flex flex-[1] flex-col gap-[3px] midi__skeleton-main">
          <Skeleton width="48%" height="0.9rem" />
          <div className="flex gap-[var(--ih-space-1)] midi__skeleton-meta">
            <Skeleton width="4rem" height="0.8rem" radius="999px" />
            <Skeleton width="3rem" height="0.8rem" radius="999px" />
          </div>
        </div>
      </div>
      <Skeleton width="5rem" height="1rem" radius="999px" />
    </li>
  );
}

export function MidiPanelSkeleton(): ReactElement {
  return (
    <section
      className="flex flex-col gap-[var(--ih-space-3)] p-[0] [border:0] rounded-[0] [background:transparent] text-[var(--ih-text)] midi"
      aria-label="MIDI inputs"
      aria-busy="true"
      data-testid="midi-panel"
      data-loading="true"
    >
      <header className="flex flex-wrap items-start justify-between gap-[var(--ih-space-2)] pb-[var(--ih-space-3)] [border-bottom:1px_solid_var(--ih-border)] midi__head">
        <div>
          <p className="m-[0_0_2px] text-[var(--ih-muted)] text-[12px] font-bold tracking-[0.12em] uppercase midi__eyebrow">
            Controllers
          </p>
          <h2 className="m-[0] text-[var(--ih-text-bright)] text-[18px] font-semibold midi__title">
            MIDI
          </h2>
        </div>
        <Skeleton width="9rem" height="2rem" radius="999px" />
      </header>

      <ul
        className="grid gap-[2px] m-[0] p-[0] [list-style:none] midi__inputs"
        aria-hidden="true"
      >
        {[0, 1, 2].map((index) => (
          <MidiRowSkeleton key={index} />
        ))}
      </ul>

      <p
        className="absolute w-[1px] h-[1px] p-[0] -m-[1px] overflow-hidden [clip:rect(0,_0,_0,_0)] whitespace-nowrap [border:0] loading-sr-only"
        role="status"
        data-testid="midi-loading"
      >
        Reading the MIDI inputs…
      </p>
    </section>
  );
}
