import type { ReactElement } from "react";

import type { ControlAudioState } from "../../../api/client";
import { formatMs } from "../utils/model";

interface LatencyReadoutProps {
  readonly latency: ControlAudioState["latency"];
}

export function LatencyReadout({ latency }: LatencyReadoutProps): ReactElement {
  return (
    <dl
      className="m-0 grid grid-cols-[repeat(4,_minmax(0,_1fr))] gap-[6px] [&_div]:flex [&_div]:min-w-0 [&_div]:flex-col [&_div]:gap-[1px] [&_dt]:text-[9px] [&_dt]:font-bold [&_dt]:uppercase [&_dt]:tracking-[0.06em] [&_dt]:text-[var(--ab-muted)] [&_dd]:m-0 [&_dd]:text-[12px] [&_dd]:text-[var(--ab-text-bright)] [&_dd]:[font-family:var(--ih-mono)] [&_dd]:[font-variant-numeric:tabular-nums] max-[720px]:grid-cols-[repeat(2,_minmax(0,_1fr))] audio-settings__latency"
      aria-label="Latency readout"
    >
      <div>
        <dt>Buffer</dt>
        <dd data-testid="latency-buffer">{formatMs(latency.bufferMs)} ms</dd>
      </div>
      <div>
        <dt>Device</dt>
        <dd data-testid="latency-device">{formatMs(latency.deviceMs)} ms</dd>
      </div>
      <div>
        <dt>Chains</dt>
        <dd data-testid="latency-chain">{formatMs(latency.chainMs)} ms</dd>
      </div>
      <div className="[&_dd]:text-[var(--ab-orange-bright)] audio-settings__latency-total">
        <dt>Total</dt>
        <dd data-testid="latency-total">{formatMs(latency.totalMs)} ms</dd>
      </div>
    </dl>
  );
}
