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
    <div className="flex flex-col justify-center gap-[1px] p-[var(--ih-space-2)] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-panel)] text-[var(--ih-muted)] text-[11px] tracking-[0.04em] uppercase [&_strong]:text-[var(--ih-text-bright)] [&_strong]:[font-family:var(--ih-mono)] [&_strong]:text-[22px] [&_strong]:font-medium [&_strong]:leading-[1.1] [&_strong]:[font-variant-numeric:tabular-nums] audio-settings__xruns">
      <span>Xruns</span>
      <strong data-testid="xrun-count">{xruns}</strong>
      <span className="text-[var(--ih-muted)] text-[11px] audio-settings__muted">
        device {deviceXruns} · callback {callbackOverruns}
      </span>
    </div>
  );
}
