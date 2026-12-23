import type { ReactElement } from "react";

import type { ControlAudioWizard } from "../../../api/client";
import { Spinner } from "../../loading";
import { AbButton } from "../../../ui";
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
    <div className="flex flex-wrap items-center gap-[6px_8px] border border-[var(--ab-line)] bg-[var(--ab-stage)] px-[8px] py-[6px] audio-settings__wizard-control">
      <AbButton
        variant="active"
        className="font-bold"
        help="Probe 64, 96 and 128 frame buffers at every supported sample rate and recommend the lowest stable latency."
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
      </AbButton>
      <span className="text-[9px] text-[var(--ab-muted)] audio-settings__muted">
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
