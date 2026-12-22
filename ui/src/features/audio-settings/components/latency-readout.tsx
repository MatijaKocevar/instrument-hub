import type { ReactElement } from "react";

import type { ControlAudioState } from "../../../api/client";
import { formatMs } from "../utils/model";

interface LatencyReadoutProps {
  readonly latency: ControlAudioState["latency"];
}

export function LatencyReadout({ latency }: LatencyReadoutProps): ReactElement {
  return (
    <dl
      className="grid grid-cols-[repeat(4,_minmax(0,_1fr))] gap-[var(--ih-space-1)] m-[0] p-[var(--ih-space-2)] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-panel)] [&_div]:flex [&_div]:flex-col-reverse [&_div]:gap-[2px] [&_dt]:text-[var(--ih-muted)] [&_dt]:text-[10px] [&_dt]:tracking-[0.08em] [&_dt]:uppercase [&_dd]:m-[0] [&_dd]:text-[var(--ih-text-bright)] [&_dd]:[font-family:var(--ih-mono)] [&_dd]:text-[14px] [&_dd]:[font-variant-numeric:tabular-nums] max-[720px]:grid-cols-[repeat(2,_minmax(0,_1fr))] [.audio-settings\_\_panel_&]:[border:0] [.audio-settings\_\_panel_&]:p-[0] [.audio-settings\_\_panel_&]:[background:transparent] audio-settings__latency"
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
      <div className="[&_dd]:text-[var(--ih-accent-bright)] audio-settings__latency-total">
        <dt>Total</dt>
        <dd data-testid="latency-total">{formatMs(latency.totalMs)} ms</dd>
      </div>
    </dl>
  );
}
