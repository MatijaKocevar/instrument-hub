import type { ReactElement } from "react";

interface XrunCounterProps {
  readonly xruns: number;
  readonly deviceXruns: number;
  readonly callbackOverruns: number;
}

export function XrunCounter({
  xruns,
  deviceXruns,
  callbackOverruns,
}: XrunCounterProps): ReactElement {
  return (
    <div className="flex flex-wrap items-baseline gap-x-[6px] gap-y-[1px] border border-[var(--ab-line)] bg-[var(--ab-deep)] px-[7px] py-[4px] text-[9px] uppercase tracking-[0.06em] text-[var(--ab-muted)] audio-settings__xruns">
      <span>Xruns</span>
      <strong
        className="text-[14px] font-medium leading-none text-[var(--ab-text-bright)] [font-family:var(--ih-mono)] [font-variant-numeric:tabular-nums]"
        data-testid="xrun-count"
      >
        {xruns}
      </strong>
      <span className="text-[9px] text-[var(--ab-muted)] audio-settings__muted">
        device {deviceXruns} · callback {callbackOverruns}
      </span>
    </div>
  );
}
