import type { ReactElement, ReactNode } from "react";

import type { ControlPatch } from "../../../api/client";
import { sourceKindLabel } from "../utils/source";

interface SourceCardProps {
  readonly patch: ControlPatch;
  readonly children?: ReactNode;
}

export function SourceCard({ patch, children }: SourceCardProps): ReactElement {
  const instrument = patch.instrument;

  return (
    <section
      className="flex flex-col gap-[var(--ih-space-2)] min-w-[0] p-[12px_var(--ih-space-3)] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] [background:var(--ih-panel-gradient)] shadow-[var(--ih-shadow)] instrument__card [.stage\_\_instrument_&]:flex [.stage\_\_instrument_&]:flex-none [.stage\_\_instrument_&]:flex-row [.stage\_\_instrument_&]:flex-nowrap [.stage\_\_instrument_&]:items-center [.stage\_\_instrument_&]:gap-[var(--ih-space-2)] [.stage\_\_instrument_&]:min-w-[0] [.stage\_\_instrument_&]:min-h-[48px] [.stage\_\_instrument_&]:p-[6px_10px] max-[900px]:[.stage\_\_instrument_&]:flex-wrap instrument__source-card"
      aria-label="Instrument source"
      data-testid="instrument-source-card"
    >
      <header className="flex items-baseline justify-between gap-[var(--ih-space-2)] pb-[6px] [border-bottom:1px_solid_var(--ih-border)] [.stage\_\_instrument_.instrument\_\_source-card_&]:hidden [.stage\_\_instrument_.instrument\_\_chain-card_&]:pb-[4px] instrument__card-head">
        <h3 className="m-[0] text-[var(--ih-text-bright)] text-[13px] font-bold tracking-[0.1em] uppercase instrument__card-title">
          Source
        </h3>
        <span className="text-[var(--ih-muted)] [font-family:var(--ih-mono)] text-[11px] [font-variant-numeric:tabular-nums] text-right instrument__card-hint">
          {sourceKindLabel(instrument.kind)}
        </span>
      </header>

      <div className="flex flex-wrap items-baseline gap-[var(--ih-space-1)_var(--ih-space-3)] [.stage\_\_instrument_.instrument\_\_source-card_&]:flex [.stage\_\_instrument_.instrument\_\_source-card_&]:flex-auto [.stage\_\_instrument_.instrument\_\_source-card_&]:flex-nowrap [.stage\_\_instrument_.instrument\_\_source-card_&]:items-baseline [.stage\_\_instrument_.instrument\_\_source-card_&]:gap-[var(--ih-space-1)_var(--ih-space-2)] [.stage\_\_instrument_.instrument\_\_source-card_&]:min-w-[0] [.stage\_\_instrument_.instrument\_\_source-card_&]:overflow-hidden max-[900px]:[.stage\_\_instrument_.instrument\_\_source-card_&]:flex-full instrument__source-summary">
        <p
          className="[.instrument\_\_source-summary_&]:flex-auto flex flex-wrap items-baseline gap-[var(--ih-space-1)_var(--ih-space-2)] m-[0] [.stage\_\_instrument_.instrument\_\_source-card_&]:flex-[0_1_auto] [.stage\_\_instrument_.instrument\_\_source-card_&]:flex-nowrap [.stage\_\_instrument_.instrument\_\_source-card_&]:min-w-[0] [.stage\_\_instrument_.instrument\_\_source-card_&]:overflow-hidden instrument__source"
          data-testid="instrument-source"
          data-kind={instrument.kind}
          data-id={instrument.id}
          data-name={instrument.name}
        >
          <span className="text-[14px] text-[var(--ih-text-bright)] [.stage\_\_instrument_.instrument\_\_source-card_&]:overflow-hidden [.stage\_\_instrument_.instrument\_\_source-card_&]:text-[14px] [.stage\_\_instrument_.instrument\_\_source-card_&]:text-ellipsis [.stage\_\_instrument_.instrument\_\_source-card_&]:whitespace-nowrap instrument__source-name">
            {instrument.name}
          </span>
          <span className="text-[var(--ih-muted)] text-[12px] [.stage\_\_instrument_.instrument\_\_source-card_&]:hidden instrument__source-kind">
            {sourceKindLabel(instrument.kind)}
          </span>
        </p>

        <dl className="[.instrument\_\_source-summary_&]:flex [.instrument\_\_source-summary_&]:flex-[0_1_auto] [.instrument\_\_source-summary_&]:flex-wrap [.instrument\_\_source-summary_&]:gap-[var(--ih-space-1)_var(--ih-space-3)] [.instrument\_\_source-summary_&]:ml-[auto] grid grid-cols-[repeat(auto-fit,_minmax(120px,_1fr))] gap-[var(--ih-space-2)] m-[0] [&_div]:min-w-[0] [&_dt]:text-[var(--ih-muted)] [&_dt]:text-[12px] [&_dt]:tracking-[0.08em] [&_dt]:uppercase [&_dd]:m-[1px_0_0] [&_dd]:text-[var(--ih-text)] [&_dd]:[font-family:var(--ih-mono)] [&_dd]:text-[13px] [&_dd]:[font-variant-numeric:tabular-nums] [&_dd]:[overflow-wrap:anywhere] max-[720px]:[.instrument\_\_source-summary_&]:ml-[0] instrument__meta [&_>div]:flex [&_>div]:items-baseline [&_>div]:gap-[5px] [&_dt]:text-[11px] [&_dd]:m-[0] [&_dd]:text-[12px] [.stage\_\_instrument_.instrument\_\_source-card_&]:flex [.stage\_\_instrument_.instrument\_\_source-card_&]:flex-[0_1_auto] [.stage\_\_instrument_.instrument\_\_source-card_&]:flex-nowrap [.stage\_\_instrument_.instrument\_\_source-card_&]:gap-[var(--ih-space-2)] [.stage\_\_instrument_.instrument\_\_source-card_&]:min-w-[0] [.stage\_\_instrument_.instrument\_\_source-card_&]:overflow-hidden [.stage\_\_instrument_.instrument\_\_source-card_&_>div]:flex-none [.stage\_\_instrument_.instrument\_\_source-card_&_dt]:text-[10px] [.stage\_\_instrument_.instrument\_\_source-card_&_dd]:text-[11px] [.stage\_\_instrument_.instrument\_\_source-card_&_dd]:whitespace-nowrap max-[1200px]:[.stage\_\_instrument_.instrument\_\_source-card_&_>div:not(:first-child)]:hidden instrument__meta--inline">
          {instrument.pluginFormat !== undefined &&
          instrument.pluginFormat.length > 0 ? (
            <div>
              <dt>Format</dt>
              <dd data-testid="source-format">{instrument.pluginFormat}</dd>
            </div>
          ) : null}
          {instrument.pluginManufacturer !== undefined &&
          instrument.pluginManufacturer.length > 0 ? (
            <div>
              <dt>Manufacturer</dt>
              <dd data-testid="source-manufacturer">
                {instrument.pluginManufacturer}
              </dd>
            </div>
          ) : null}
          {instrument.pluginVersion !== undefined &&
          instrument.pluginVersion.length > 0 ? (
            <div>
              <dt>Version</dt>
              <dd data-testid="source-version">{instrument.pluginVersion}</dd>
            </div>
          ) : null}
          {instrument.samplePath !== undefined &&
          instrument.samplePath.length > 0 ? (
            <div>
              <dt>Kit</dt>
              <dd data-testid="source-sample-path">{instrument.samplePath}</dd>
            </div>
          ) : null}
        </dl>
      </div>

      {children}
    </section>
  );
}
