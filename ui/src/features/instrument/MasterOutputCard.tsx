import type { ReactElement } from "react";

import type { ControlFxChain } from "../../api/client";
import { formatPan, trackDbForGain } from "../grid";
import { latencyReadout } from "./latencyReadout";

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
      className="instrument__card instrument__source-card master-output"
      aria-label="Master output"
      data-testid="master-output-card"
    >
      <div className="instrument__source-summary">
        <p className="instrument__source">
          <span className="instrument__source-name">Master output</span>
          <span className="instrument__source-kind">Main out · stereo</span>
        </p>

        <dl className="instrument__meta instrument__meta--inline">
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
