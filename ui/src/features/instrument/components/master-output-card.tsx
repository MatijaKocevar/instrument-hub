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
      className="flex flex-none w-[264px] h-full min-h-0 flex-col [border:1px_solid_var(--ab-line)] [background:var(--ih-panel-raised)] max-[720px]:basis-[240px] max-[720px]:w-[240px] instrument__instrument-card master-output"
      aria-label="Master output"
      data-testid="master-output-card"
    >
      <div className="flex h-[22px] flex-none items-center gap-[4px] min-w-[0] px-[6px] [border-bottom:1px_solid_var(--ab-line)] [background:var(--ab-canvas)] instrument__titlebar master-output__titlebar">
        <span className="[font-family:var(--ih-mono)] [font-variant-numeric:tabular-nums] text-[var(--ab-orange)] text-[9px] font-bold tracking-[0.04em]">
          OUT
        </span>
        <h3 className="m-[0] overflow-hidden text-[var(--ab-text-bright)] text-[11px] font-bold leading-[1.2] text-ellipsis whitespace-nowrap">
          Master output
        </h3>
      </div>

      <div className="flex min-h-0 flex-auto flex-col gap-[4px] p-[6px]">
        <dl className="grid grid-cols-[repeat(2,_minmax(0,_1fr))] gap-[4px_8px] m-[0] [&_div]:min-w-[0] [&_dt]:text-[var(--ab-muted)] [&_dt]:text-[9px] [&_dt]:uppercase [&_dt]:tracking-[0.04em] [&_dd]:m-[1px_0_0] [&_dd]:text-[var(--ab-text-bright)] [&_dd]:[font-family:var(--ih-mono)] [&_dd]:text-[10px] [&_dd]:[font-variant-numeric:tabular-nums]">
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
            <dt>Effects</dt>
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

        <p className="m-[0] mt-[auto] text-[var(--ab-dim)] text-[9px] leading-[1.2]">
          Main out · stereo
        </p>
      </div>
    </section>
  );
}
