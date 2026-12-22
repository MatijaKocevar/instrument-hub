import type { ReactElement } from "react";

import type { ControlAudioWizard } from "../../../api/client";
import { Spinner } from "../../loading";
import { AudioSetupDialog } from "./audio-setup-dialog";

interface AudioSetupControlProps {
  readonly wizard: ControlAudioWizard | null;
  readonly busy: boolean;
  readonly onRecommend?: (() => void) | undefined;
  readonly onApply?: (() => void) | undefined;
  readonly onDismiss?: (() => void) | undefined;
}

export function AudioSetupControl({
  wizard,
  busy,
  onRecommend,
  onApply,
  onDismiss,
}: AudioSetupControlProps): ReactElement {
  return (
    <div className="flex flex-wrap items-center gap-[var(--ih-space-1)_var(--ih-space-2)] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] p-[var(--ih-space-2)] [background:var(--ih-panel)] audio-settings__wizard-control">
      <button
        type="button"
        className="inline-flex min-h-[44px] items-center justify-center gap-[var(--ih-space-1)] [border:1px_solid_var(--ih-accent)] rounded-[var(--ih-radius)] p-[0_10px] [background:var(--ih-accent-soft)] text-[var(--ih-accent-bright)] [font:inherit] text-[12px] font-semibold cursor-pointer [touch-action:manipulation] [&:disabled]:[cursor:progress] [&:disabled]:opacity-[0.55] audio-settings__wizard-button"
        data-testid="audio-wizard-button"
        disabled={busy || onRecommend === undefined}
        onClick={() => {
          onRecommend?.();
        }}
      >
        {busy && wizard === null ? (
          <Spinner label="Testing the audio setup" />
        ) : null}
        {busy && wizard === null ? "Testing…" : "Test & recommend"}
      </button>
      <span className="text-[var(--ih-muted)] text-[11px] audio-settings__muted">
        Probes 64, 96 and 128 frames at every supported rate.
      </span>

      {busy || wizard !== null ? (
        <AudioSetupDialog
          wizard={wizard}
          busy={busy}
          onApply={onApply}
          onDismiss={onDismiss}
        />
      ) : null}
    </div>
  );
}
