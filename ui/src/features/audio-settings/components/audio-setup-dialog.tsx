import type { ReactElement } from "react";

import type { ControlAudioWizard } from "../../../api/client";
import { Spinner } from "../../loading";
import { formatMs, formatSampleRate } from "../utils/model";

interface AudioSetupDialogProps {
  readonly wizard: ControlAudioWizard | null;
  readonly busy: boolean;
  readonly onApply?: (() => void) | undefined;
  readonly onDismiss?: (() => void) | undefined;
}

export function AudioSetupDialog({
  wizard,
  busy,
  onApply,
  onDismiss,
}: AudioSetupDialogProps): ReactElement {
  return (
    <div
      className="flex-full grid gap-[var(--ih-space-2)] [border:1px_solid_var(--ih-accent)] rounded-[var(--ih-radius)] p-[var(--ih-space-3)] [background:var(--ih-panel)] audio-wizard"
      role="dialog"
      aria-modal="true"
      aria-label="Audio setup recommendation"
      data-testid="audio-wizard"
      data-valid={wizard?.valid ?? false}
    >
      <div className="flex items-center justify-between gap-[var(--ih-space-2)] pb-[var(--ih-space-2)] [border-bottom:1px_solid_var(--ih-border)] [&_h2]:m-[0] [&_h2]:text-[var(--ih-text-bright)] [&_h2]:text-[12px] [&_h2]:font-bold [&_h2]:tracking-[0.1em] [&_h2]:uppercase audio-wizard__header">
        <h2>Test &amp; recommend</h2>
        <button
          type="button"
          className="w-[36px] h-[36px] [border:1px_solid_var(--ih-border-strong)] rounded-[var(--ih-radius)] [background:var(--ih-panel-raised)] text-[var(--ih-text)] [font:inherit] text-[16px] cursor-pointer audio-wizard__close"
          data-testid="audio-wizard-dismiss"
          aria-label="Close"
          disabled={busy}
          onClick={() => {
            onDismiss?.();
          }}
        >
          ×
        </button>
      </div>

      {busy && wizard === null ? (
        <p data-testid="audio-wizard-busy">
          Testing the soundcard at 64, 96 and 128 frames…
        </p>
      ) : null}

      {wizard !== null && wizard.valid ? (
        <>
          <p
            className="m-[0] text-[var(--ih-text)] text-[13px] [&_strong]:text-[var(--ih-accent-bright)] audio-wizard__summary"
            data-testid="audio-wizard-summary"
          >
            <strong>{wizard.deviceName}</strong> ·{" "}
            {wizard.profile === "pro-audio" ? "pro-audio" : "standard"} profile
            · {formatSampleRate(wizard.sampleRate)} / {wizard.bufferSize} frames
            · {formatMs(wizard.latencyMs)} ms
          </p>

          <table className="w-[100%] [border-collapse:collapse] [font-family:var(--ih-mono)] text-[12px] [font-variant-numeric:tabular-nums] [&_th]:[border-bottom:1px_solid_var(--ih-border)] [&_th]:p-[4px_6px] [&_th]:text-left [&_td]:[border-bottom:1px_solid_var(--ih-border)] [&_td]:p-[4px_6px] [&_td]:text-left [&_th]:text-[var(--ih-muted)] [&_th]:text-[10px] [&_th]:tracking-[0.08em] [&_th]:uppercase [&_tr[data-recommended=true]_td]:[background:var(--ih-accent-soft)] [&_tr[data-recommended=true]_td]:text-[var(--ih-accent-bright)] [&_tr[data-stable=false]_td:nth-child(4)]:text-[var(--ih-warning)] audio-wizard__table">
            <thead>
              <tr>
                <th>Rate</th>
                <th>Buffer</th>
                <th>Latency</th>
                <th>Xruns</th>
                <th>Result</th>
              </tr>
            </thead>
            <tbody>
              {wizard.candidates.map((candidate) => (
                <tr
                  key={`${candidate.sampleRate}-${candidate.bufferSize}`}
                  data-testid="audio-wizard-candidate"
                  data-stable={candidate.stable}
                  data-recommended={candidate.recommended}
                >
                  <td>{formatSampleRate(candidate.sampleRate)}</td>
                  <td>{candidate.bufferSize}</td>
                  <td>{formatMs(candidate.latencyMs)} ms</td>
                  <td>{candidate.xruns}</td>
                  <td>
                    {candidate.recommended
                      ? "Recommended"
                      : candidate.stable
                        ? "Stable"
                        : candidate.opened
                          ? "Xruns"
                          : "Unavailable"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <p
            className="m-[0] text-[var(--ih-muted)] text-[12px] leading-[1.45] audio-wizard__tradeoff"
            data-testid="audio-wizard-tradeoff"
          >
            {wizard.tradeoff}
          </p>

          {wizard.measuredMs > 0 ? (
            <p className="text-[var(--ih-muted)] text-[11px] audio-settings__muted">
              Measured loopback round trip: {formatMs(wizard.measuredMs)} ms
            </p>
          ) : null}

          <div className="flex flex-wrap gap-[var(--ih-space-1)] [&_button]:inline-flex [&_button]:min-h-[44px] [&_button]:items-center [&_button]:justify-center [&_button]:gap-[var(--ih-space-1)] [&_button]:[border:1px_solid_var(--ih-border-strong)] [&_button]:rounded-[var(--ih-radius)] [&_button]:p-[0_10px] [&_button]:[background:var(--ih-panel-raised)] [&_button]:text-[var(--ih-text)] [&_button]:[font:inherit] [&_button]:text-[12px] [&_button]:font-semibold [&_button]:cursor-pointer [&_button]:[touch-action:manipulation] [&_button:disabled]:[cursor:progress] [&_button:disabled]:opacity-[0.55] audio-wizard__actions">
            <button
              type="button"
              className="[.audio-wizard\_\_actions_&]:[border-color:var(--ih-accent)] [.audio-wizard\_\_actions_&]:[background:var(--ih-accent-soft)] [.audio-wizard\_\_actions_&]:text-[var(--ih-accent-bright)] audio-wizard__apply"
              data-testid="audio-wizard-apply"
              disabled={busy || onApply === undefined}
              onClick={() => {
                onApply?.();
              }}
            >
              {busy ? <Spinner label="Applying the audio setup" /> : null}
              {busy ? "Applying…" : "Apply"}
            </button>
            <button
              type="button"
              data-testid="audio-wizard-cancel"
              disabled={busy}
              onClick={() => {
                onDismiss?.();
              }}
            >
              Cancel
            </button>
          </div>
        </>
      ) : null}
    </div>
  );
}
