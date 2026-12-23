import type { ReactElement } from "react";

import type { ControlAudioWizard } from "../../../api/client";
import { Spinner } from "../../loading";
import { AbButton, AbIconButton } from "../../../ui";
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
      className="grid w-full basis-full gap-[6px] border border-[var(--ab-line)] border-t-[2px] border-t-[var(--ab-orange)] bg-[var(--ab-stage)] p-[8px] audio-wizard"
      role="dialog"
      aria-modal="true"
      aria-label="Audio setup recommendation"
      data-testid="audio-wizard"
      data-valid={wizard?.valid ?? false}
    >
      <div className="flex items-center justify-between gap-[8px] border-b border-[var(--ab-line)] pb-[5px] audio-wizard__header">
        <h2 className="m-0 text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--ab-text-bright)]">
          Test &amp; recommend
        </h2>
        <AbIconButton
          label="Close"
          help="Close the audio setup recommendation without applying it."
          data-testid="audio-wizard-dismiss"
          disabled={busy}
          onClick={() => {
            onDismiss?.();
          }}
        >
          ×
        </AbIconButton>
      </div>

      {busy && wizard === null ? (
        <p
          className="m-0 text-[10px] text-[var(--ab-muted)]"
          data-testid="audio-wizard-busy"
        >
          Testing the soundcard at 64, 96 and 128 frames…
        </p>
      ) : null}

      {wizard !== null && wizard.valid ? (
        <>
          <p
            className="m-0 text-[11px] leading-[1.35] text-[var(--ab-text)] [&_strong]:text-[var(--ab-orange-bright)] audio-wizard__summary"
            data-testid="audio-wizard-summary"
          >
            <strong>{wizard.deviceName}</strong> ·{" "}
            {wizard.profile === "pro-audio" ? "pro-audio" : "standard"} profile
            · {formatSampleRate(wizard.sampleRate)} / {wizard.bufferSize} frames
            · {formatMs(wizard.latencyMs)} ms
          </p>

          <table className="w-full border-collapse [font-family:var(--ih-mono)] text-[10px] [font-variant-numeric:tabular-nums] [&_th]:border-b [&_th]:border-[var(--ab-line)] [&_th]:px-[5px] [&_th]:py-[3px] [&_th]:text-left [&_th]:text-[9px] [&_th]:font-bold [&_th]:uppercase [&_th]:tracking-[0.08em] [&_th]:text-[var(--ab-muted)] [&_td]:border-b [&_td]:border-[var(--ab-line)] [&_td]:px-[5px] [&_td]:py-[3px] [&_td]:text-left [&_tr[data-recommended=true]_td]:bg-[var(--ih-accent-soft)] [&_tr[data-recommended=true]_td]:text-[var(--ab-orange-bright)] [&_tr[data-stable=false]_td:nth-child(4)]:text-[var(--ab-yellow)] audio-wizard__table">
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
            className="m-0 text-[10px] leading-[1.35] text-[var(--ab-muted)] audio-wizard__tradeoff"
            data-testid="audio-wizard-tradeoff"
          >
            {wizard.tradeoff}
          </p>

          {wizard.measuredMs > 0 ? (
            <p className="m-0 text-[9px] text-[var(--ab-muted)] audio-settings__muted">
              Measured loopback round trip: {formatMs(wizard.measuredMs)} ms
            </p>
          ) : null}

          <div className="flex flex-wrap gap-[4px] audio-wizard__actions">
            <AbButton
              variant="active"
              className="font-bold disabled:cursor-progress audio-wizard__apply"
              help="Apply the recommended sample rate and buffer size."
              data-testid="audio-wizard-apply"
              disabled={busy || onApply === undefined}
              onClick={() => {
                onApply?.();
              }}
            >
              {busy ? <Spinner label="Applying the audio setup" /> : null}
              {busy ? "Applying…" : "Apply"}
            </AbButton>
            <AbButton
              help="Dismiss the recommendation without changing audio settings."
              data-testid="audio-wizard-cancel"
              disabled={busy}
              onClick={() => {
                onDismiss?.();
              }}
            >
              Cancel
            </AbButton>
          </div>
        </>
      ) : null}
    </div>
  );
}
