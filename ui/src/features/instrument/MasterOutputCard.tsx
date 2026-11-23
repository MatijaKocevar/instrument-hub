import type { ReactElement } from "react";

import type { ControlFxChain } from "../../api/client";
import { trackDbForGain } from "../grid";
import { clampPan, formatPan } from "./format";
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
  const pan = clampPan(balance);

  return (
    <section
      className="instrument__card instrument__source-card master-output"
      aria-label="Master output"
      data-testid="master-output-card"
    >
      <header className="instrument__card-head">
        <h3 className="instrument__card-title">Master output</h3>
        <span className="instrument__card-hint">Main out · stereo</span>
      </header>

      <dl className="master-output__stats">
        <div>
          <dt>Gain</dt>
          <dd data-testid="master-output-gain">
            {trackDbForGain(gain).toFixed(1)} dB
          </dd>
        </div>
        <div>
          <dt>Balance</dt>
          <dd data-testid="master-output-balance">{formatPan(pan)}</dd>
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
            {latencyReadout(chain?.latencySamples ?? 0, chain?.latencyMs ?? 0)}
          </dd>
        </div>
      </dl>

      <p className="instrument__field-hint">
        Master inserts run after the track mix and before the master fader and
        limiter.
      </p>
    </section>
  );
}
