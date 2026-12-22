import type { ReactElement } from "react";

import { Skeleton } from "../../loading";

function SourceSkeleton(): ReactElement {
  return (
    <section
      className="flex flex-col gap-[var(--ih-space-2)] min-w-[0] p-[12px_var(--ih-space-3)] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] [background:var(--ih-panel-gradient)] shadow-[var(--ih-shadow)] instrument__card [.stage\_\_instrument_&]:flex [.stage\_\_instrument_&]:flex-none [.stage\_\_instrument_&]:flex-row [.stage\_\_instrument_&]:flex-nowrap [.stage\_\_instrument_&]:items-center [.stage\_\_instrument_&]:gap-[var(--ih-space-2)] [.stage\_\_instrument_&]:min-w-[0] [.stage\_\_instrument_&]:min-h-[48px] [.stage\_\_instrument_&]:p-[6px_10px] max-[900px]:[.stage\_\_instrument_&]:flex-wrap instrument__source-card"
      aria-hidden="true"
      data-testid="instrument-source-card"
    >
      <header className="flex items-baseline justify-between gap-[var(--ih-space-2)] pb-[6px] [border-bottom:1px_solid_var(--ih-border)] [.stage\_\_instrument_.instrument\_\_source-card_&]:hidden [.stage\_\_instrument_.instrument\_\_chain-card_&]:pb-[4px] instrument__card-head">
        <h3 className="m-[0] text-[var(--ih-text-bright)] text-[13px] font-bold tracking-[0.1em] uppercase instrument__card-title">
          Source
        </h3>
        <Skeleton width="4.5rem" height="0.7rem" />
      </header>

      <div className="flex flex-wrap items-baseline gap-[var(--ih-space-1)_var(--ih-space-3)] [.stage\_\_instrument_.instrument\_\_source-card_&]:flex [.stage\_\_instrument_.instrument\_\_source-card_&]:flex-auto [.stage\_\_instrument_.instrument\_\_source-card_&]:flex-nowrap [.stage\_\_instrument_.instrument\_\_source-card_&]:items-baseline [.stage\_\_instrument_.instrument\_\_source-card_&]:gap-[var(--ih-space-1)_var(--ih-space-2)] [.stage\_\_instrument_.instrument\_\_source-card_&]:min-w-[0] [.stage\_\_instrument_.instrument\_\_source-card_&]:overflow-hidden max-[900px]:[.stage\_\_instrument_.instrument\_\_source-card_&]:flex-full instrument__source-summary">
        <Skeleton width="55%" height="1.2rem" />
      </div>
      <div className="grid grid-cols-[minmax(0,_1fr)_minmax(0,_1fr)] gap-[var(--ih-space-1)_var(--ih-space-4)] pt-[var(--ih-space-2)] [border-top:1px_solid_var(--ih-border)] max-[1200px]:grid-cols-[minmax(0,_1fr)] [.stage\_\_instrument_.instrument\_\_source-card_&]:flex [.stage\_\_instrument_.instrument\_\_source-card_&]:flex-none [.stage\_\_instrument_.instrument\_\_source-card_&]:items-center [.stage\_\_instrument_.instrument\_\_source-card_&]:gap-[var(--ih-space-1)] [.stage\_\_instrument_.instrument\_\_source-card_&]:p-[0] [.stage\_\_instrument_.instrument\_\_source-card_&]:[border:0] max-[900px]:[.stage\_\_instrument_.instrument\_\_source-card_&]:flex-full max-[900px]:[.stage\_\_instrument_.instrument\_\_source-card_&]:flex-wrap max-[900px]:[.stage\_\_instrument_.instrument\_\_source-card_&]:justify-start instrument__source-actions">
        <Skeleton width="100%" height="2.25rem" radius="8px" />
        <Skeleton width="100%" height="2.25rem" radius="8px" />
      </div>
      <Skeleton width="7rem" height="1.1rem" />
    </section>
  );
}

function InsertRowsSkeleton(): ReactElement {
  return (
    <ol
      className="flex flex-none gap-[var(--ih-space-2)] m-[0] p-[0] [list-style:none] instrument__inserts"
      aria-hidden="true"
    >
      {[0, 1].map((index) => (
        <li
          className="flex flex-[0_0_264px] w-[264px] min-h-[172px] flex-col gap-[var(--ih-space-1)] p-[10px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] [background:var(--ih-panel-raised)] shadow-[var(--ih-shadow)] max-[720px]:basis-[240px] max-[720px]:w-[240px] [.stage\_\_instrument_&]:min-h-[150px] max-[900px]:[.stage\_\_instrument_&]:min-h-[172px] instrument__insert pointer-events-none instrument__insert--skeleton"
          key={index}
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
  );
}

export function InstrumentSkeleton({
  following,
}: {
  readonly following: boolean;
}): ReactElement {
  return (
    <section
      className="[.app[data-route=instrument]_&]:flex-auto [.app[data-route=instrument]_&]:min-h-[0] flex flex-col gap-[var(--ih-space-3)] min-w-[0] min-h-[0] max-[900px]:[.app[data-route=instrument]_&]:flex-none [.stage\_\_instrument_&]:flex-auto [.stage\_\_instrument_&]:gap-[var(--ih-space-1)] [.stage\_\_instrument_&]:min-h-[0] [.stage\_\_instrument_&]:overflow-hidden max-[900px]:[.stage\_\_instrument_&]:flex-none max-[900px]:[.stage\_\_instrument_&]:overflow-visible instrument"
      data-testid="instrument-page"
      data-slot={-1}
      data-following={following ? "true" : "false"}
      aria-busy="true"
    >
      <header
        className="flex flex-col gap-[2px] pb-[var(--ih-space-2)] [border-bottom:1px_solid_var(--ih-border)] [.stage\_\_instrument_&]:flex [.stage\_\_instrument_&]:flex-row [.stage\_\_instrument_&]:flex-wrap [.stage\_\_instrument_&]:items-center [.stage\_\_instrument_&]:gap-[4px_var(--ih-space-2)] [.stage\_\_instrument_&]:pb-[var(--ih-space-1)] instrument__head"
        aria-hidden="true"
      >
        <Skeleton width="7.5rem" height="0.7rem" />
        <Skeleton width="min(24rem, 70%)" height="2.4rem" radius="0.5rem" />
        <Skeleton width="17rem" height="0.8rem" />
        <div className="flex flex-wrap items-center gap-[var(--ih-space-1)] mt-[2px] [.instrument\_\_head-meta_&]:mt-[0] [.instrument\_\_head-meta_&]:ml-[auto] instrument__badges">
          <Skeleton width="4.5rem" height="1.5rem" radius="999px" />
          <Skeleton width="6rem" height="1.5rem" radius="999px" />
        </div>
      </header>

      <SourceSkeleton />

      <div className="grid grid-cols-[minmax(0,_1fr)] items-stretch gap-[var(--ih-space-3)] min-w-[0] min-h-[0] flex-auto max-[900px]:grid-cols-[minmax(0,_1fr)] [.stage\_\_instrument_&]:grid-cols-[minmax(0,_1fr)] [.stage\_\_instrument_&]:flex-auto [.stage\_\_instrument_&]:min-h-[0] max-[900px]:[.stage\_\_instrument_&]:flex-none instrument__workspace">
        <div className="flex flex-col gap-[var(--ih-space-1)] min-w-[0] min-h-[0] overflow-y-auto [scrollbar-color:var(--ih-border-strong)_var(--ih-inset)] max-[900px]:overflow-y-visible [.stage\_\_instrument_&]:flex-auto [.stage\_\_instrument_&]:gap-[var(--ih-space-1)] [.stage\_\_instrument_&]:min-h-[0] [.stage\_\_instrument_&]:overflow-hidden max-[900px]:[.stage\_\_instrument_&]:flex-none max-[900px]:[.stage\_\_instrument_&]:overflow-visible instrument__grid">
          <section
            className="flex flex-col gap-[var(--ih-space-2)] min-w-[0] p-[12px_var(--ih-space-3)] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] [background:var(--ih-panel-gradient)] shadow-[var(--ih-shadow)] instrument__card flex-auto max-[900px]:flex-none [.stage\_\_instrument_&]:flex-auto [.stage\_\_instrument_&]:gap-[var(--ih-space-1)] [.stage\_\_instrument_&]:min-h-[0] [.stage\_\_instrument_&]:p-[8px_10px] max-[900px]:[.stage\_\_instrument_&]:flex-none instrument__chain-card"
            aria-label="Insert chain"
            aria-busy="true"
            data-testid="fx-chain"
            data-slot={-1}
            data-count={0}
            data-latency-samples={0}
            data-latency-ms="0.000"
            data-busy="true"
          >
            <header className="flex items-baseline justify-between gap-[var(--ih-space-2)] pb-[6px] [border-bottom:1px_solid_var(--ih-border)] [.stage\_\_instrument_.instrument\_\_source-card_&]:hidden [.stage\_\_instrument_.instrument\_\_chain-card_&]:pb-[4px] instrument__card-head">
              <h3 className="m-[0] text-[var(--ih-text-bright)] text-[13px] font-bold tracking-[0.1em] uppercase instrument__card-title">
                Insert chain
              </h3>
              <Skeleton width="8rem" height="0.75rem" />
            </header>

            <dl
              className="[.instrument\_\_source-summary_&]:flex [.instrument\_\_source-summary_&]:flex-[0_1_auto] [.instrument\_\_source-summary_&]:flex-wrap [.instrument\_\_source-summary_&]:gap-[var(--ih-space-1)_var(--ih-space-3)] [.instrument\_\_source-summary_&]:ml-[auto] grid grid-cols-[repeat(auto-fit,_minmax(120px,_1fr))] gap-[var(--ih-space-2)] m-[0] [&_div]:min-w-[0] [&_dt]:text-[var(--ih-muted)] [&_dt]:text-[12px] [&_dt]:tracking-[0.08em] [&_dt]:uppercase [&_dd]:m-[1px_0_0] [&_dd]:text-[var(--ih-text)] [&_dd]:[font-family:var(--ih-mono)] [&_dd]:text-[13px] [&_dd]:[font-variant-numeric:tabular-nums] [&_dd]:[overflow-wrap:anywhere] max-[720px]:[.instrument\_\_source-summary_&]:ml-[0] instrument__meta flex flex-wrap gap-[var(--ih-space-1)_var(--ih-space-3)] m-[0] [&_>div]:flex [&_>div]:items-baseline [&_>div]:gap-[5px] [&_dt]:text-[11px] [&_dd]:m-[0] [&_dd]:text-[12px] instrument__meta--row"
              aria-hidden="true"
            >
              {[0, 1, 2].map((index) => (
                <div key={index}>
                  <dt>Latency</dt>
                  <dd>
                    <Skeleton width="4rem" height="0.85rem" />
                  </dd>
                </div>
              ))}
            </dl>

            <div className="[.instrument\_\_chain-card_&]:flex-auto [.instrument\_\_chain-card_&]:min-h-[172px] flex items-stretch gap-[var(--ih-space-2)] min-w-[0] overflow-x-auto pb-[var(--ih-space-1)] [scrollbar-color:var(--ih-border-strong)_var(--ih-inset)] max-[900px]:[.instrument\_\_chain-card_&]:flex-none [.stage\_\_instrument_.instrument\_\_chain-card_&]:flex-auto [.stage\_\_instrument_.instrument\_\_chain-card_&]:min-h-[150px] max-[900px]:[.stage\_\_instrument_.instrument\_\_chain-card_&]:flex-none max-[900px]:[.stage\_\_instrument_.instrument\_\_chain-card_&]:min-h-[172px] instrument__chain-row">
              <InsertRowsSkeleton />
              <div
                className="flex flex-[0_0_264px] w-[264px] flex-col justify-center gap-[var(--ih-space-2)] p-[10px] [border:1px_dashed_var(--ih-border-strong)] rounded-[var(--ih-radius)] [background:var(--ih-inset)] max-[720px]:basis-[240px] max-[720px]:w-[240px] instrument__add"
                aria-hidden="true"
              >
                <Skeleton width="5rem" height="0.8rem" />
                <Skeleton width="100%" height="2.5rem" radius="6px" />
                <Skeleton width="100%" height="2.75rem" radius="6px" />
              </div>
            </div>
          </section>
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
