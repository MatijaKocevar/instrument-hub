import type { ReactElement } from "react";

import type { ControlFxChain } from "../../../api/client";
import { formatPan, trackDbForGain } from "../../grid";
import { latencyReadout } from "../utils/latency-readout";

interface MasterOutputCardProps {
  readonly gain: number;
  readonly balance: number;
  readonly chain: ControlFxChain | null;
}

export function MasterOutputCard({
  gain,
  balance,
  chain,
}: MasterOutputCardProps): ReactElement {
  return (
    <section
      className="flex flex-col gap-[var(--ih-space-2)] min-w-[0] p-[12px_var(--ih-space-3)] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] [background:var(--ih-panel-gradient)] shadow-[var(--ih-shadow)] instrument__card [.stage\_\_instrument_&]:flex [.stage\_\_instrument_&]:flex-none [.stage\_\_instrument_&]:flex-row [.stage\_\_instrument_&]:flex-nowrap [.stage\_\_instrument_&]:items-center [.stage\_\_instrument_&]:gap-[var(--ih-space-2)] [.stage\_\_instrument_&]:min-w-[0] [.stage\_\_instrument_&]:min-h-[48px] [.stage\_\_instrument_&]:p-[6px_10px] max-[900px]:[.stage\_\_instrument_&]:flex-wrap instrument__source-card master-output"
      aria-label="Master output"
      data-testid="master-output-card"
    >
      <div className="flex flex-wrap items-baseline gap-[var(--ih-space-1)_var(--ih-space-3)] [.stage\_\_instrument_.instrument\_\_source-card_&]:flex [.stage\_\_instrument_.instrument\_\_source-card_&]:flex-auto [.stage\_\_instrument_.instrument\_\_source-card_&]:flex-nowrap [.stage\_\_instrument_.instrument\_\_source-card_&]:items-baseline [.stage\_\_instrument_.instrument\_\_source-card_&]:gap-[var(--ih-space-1)_var(--ih-space-2)] [.stage\_\_instrument_.instrument\_\_source-card_&]:min-w-[0] [.stage\_\_instrument_.instrument\_\_source-card_&]:overflow-hidden max-[900px]:[.stage\_\_instrument_.instrument\_\_source-card_&]:flex-full instrument__source-summary">
        <p className="[.instrument\_\_source-summary_&]:flex-auto flex flex-wrap items-baseline gap-[var(--ih-space-1)_var(--ih-space-2)] m-[0] [.stage\_\_instrument_.instrument\_\_source-card_&]:flex-[0_1_auto] [.stage\_\_instrument_.instrument\_\_source-card_&]:flex-nowrap [.stage\_\_instrument_.instrument\_\_source-card_&]:min-w-[0] [.stage\_\_instrument_.instrument\_\_source-card_&]:overflow-hidden instrument__source">
          <span className="text-[14px] text-[var(--ih-text-bright)] [.stage\_\_instrument_.instrument\_\_source-card_&]:overflow-hidden [.stage\_\_instrument_.instrument\_\_source-card_&]:text-[14px] [.stage\_\_instrument_.instrument\_\_source-card_&]:text-ellipsis [.stage\_\_instrument_.instrument\_\_source-card_&]:whitespace-nowrap instrument__source-name">
            Master output
          </span>
          <span className="text-[var(--ih-muted)] text-[12px] [.stage\_\_instrument_.instrument\_\_source-card_&]:hidden instrument__source-kind">
            Main out · stereo
          </span>
        </p>

        <dl className="[.instrument\_\_source-summary_&]:flex [.instrument\_\_source-summary_&]:flex-[0_1_auto] [.instrument\_\_source-summary_&]:flex-wrap [.instrument\_\_source-summary_&]:gap-[var(--ih-space-1)_var(--ih-space-3)] [.instrument\_\_source-summary_&]:ml-[auto] grid grid-cols-[repeat(auto-fit,_minmax(120px,_1fr))] gap-[var(--ih-space-2)] m-[0] [&_div]:min-w-[0] [&_dt]:text-[var(--ih-muted)] [&_dt]:text-[12px] [&_dt]:tracking-[0.08em] [&_dt]:uppercase [&_dd]:m-[1px_0_0] [&_dd]:text-[var(--ih-text)] [&_dd]:[font-family:var(--ih-mono)] [&_dd]:text-[13px] [&_dd]:[font-variant-numeric:tabular-nums] [&_dd]:[overflow-wrap:anywhere] max-[720px]:[.instrument\_\_source-summary_&]:ml-[0] instrument__meta [&_>div]:flex [&_>div]:items-baseline [&_>div]:gap-[5px] [&_dt]:text-[11px] [&_dd]:m-[0] [&_dd]:text-[12px] [.stage\_\_instrument_.instrument\_\_source-card_&]:flex [.stage\_\_instrument_.instrument\_\_source-card_&]:flex-[0_1_auto] [.stage\_\_instrument_.instrument\_\_source-card_&]:flex-nowrap [.stage\_\_instrument_.instrument\_\_source-card_&]:gap-[var(--ih-space-2)] [.stage\_\_instrument_.instrument\_\_source-card_&]:min-w-[0] [.stage\_\_instrument_.instrument\_\_source-card_&]:overflow-hidden [.stage\_\_instrument_.instrument\_\_source-card_&_>div]:flex-none [.stage\_\_instrument_.instrument\_\_source-card_&_dt]:text-[10px] [.stage\_\_instrument_.instrument\_\_source-card_&_dd]:text-[11px] [.stage\_\_instrument_.instrument\_\_source-card_&_dd]:whitespace-nowrap max-[1200px]:[.stage\_\_instrument_.instrument\_\_source-card_&_>div:not(:first-child)]:hidden instrument__meta--inline">
          <div>
            <dt>Gain</dt>
            <dd data-testid="master-output-gain">
              {trackDbForGain(gain).toFixed(1)} dB
            </dd>
          </div>
          <div>
            <dt>Balance</dt>
            <dd data-testid="master-output-balance">{formatPan(balance)}</dd>
          </div>
          <div>
            <dt>Inserts</dt>
            <dd data-testid="master-output-inserts">
              {chain?.inserts.length ?? 0}
            </dd>
          </div>
          <div>
            <dt>Latency</dt>
            <dd data-testid="master-output-latency">
              {latencyReadout(
                chain?.latencySamples ?? 0,
                chain?.latencyMs ?? 0,
              )}
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
