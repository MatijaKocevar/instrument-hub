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
      className="flex flex-none w-[288px] h-full min-h-0 flex-col gap-[var(--ih-space-1)] p-[10px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] [background:var(--ih-panel-raised)] shadow-[var(--ih-shadow)] max-[720px]:basis-[240px] max-[720px]:w-[240px]  instrument__instrument-card master-output"
      aria-label="Master output"
      data-testid="master-output-card"
    >
      <div className="flex items-center gap-[var(--ih-space-1)] min-w-[0]">
        <span className="[font-family:var(--ih-mono)] [font-variant-numeric:tabular-nums] text-[var(--ih-muted)] text-[12px]">
          OUT
        </span>
        <h3 className="m-[0] overflow-hidden text-[var(--ih-text-bright)] text-[14px] font-semibold leading-[1.2] text-ellipsis whitespace-nowrap">
          Master output
        </h3>
      </div>

      <dl
        className="grid grid-cols-[repeat(2,_minmax(0,_1fr))] gap-[var(--ih-space-1)_var(--ih-space-2)] m-[0] [&_div]:min-w-[0] [&_dt]:text-[var(--ih-muted)] [&_dt]:text-[10px] [&_dt]:tracking-[0.08em] [&_dt]:uppercase [&_dd]:m-[1px_0_0] [&_dd]:text-[var(--ih-text)] [&_dd]:[font-family:var(--ih-mono)] [&_dd]:text-[12px] [&_dd]:[font-variant-numeric:tabular-nums]"
      >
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
            {latencyReadout(chain?.latencySamples ?? 0, chain?.latencyMs ?? 0)}
          </dd>
        </div>
      </dl>

      <p className="m-[0] mt-[auto] text-[var(--ih-dim)] text-[11px] leading-[1.2]">
        Main out · stereo
      </p>
    </section>
  );
}
