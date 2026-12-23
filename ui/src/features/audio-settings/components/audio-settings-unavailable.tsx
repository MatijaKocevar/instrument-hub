import type { ReactElement } from "react";

import { AbButton } from "../../../ui";

export interface AudioSettingsUnavailableProps {
  readonly onRetry?: (() => void) | undefined;
}

export function AudioSettingsUnavailable({
  onRetry,
}: AudioSettingsUnavailableProps): ReactElement {
  return (
    <section
      className="flex min-w-0 flex-col gap-[8px] bg-[var(--ab-row)] p-0 text-[var(--ab-text)] audio-settings"
      aria-label="Audio settings"
      data-testid="audio-settings"
      data-unavailable="true"
    >
      <header className="flex flex-wrap items-center justify-between gap-[6px_8px] border-b border-[var(--ab-line)] pb-[6px] audio-settings__header">
        <div>
          <p className="m-0 mb-[1px] text-[9px] font-bold uppercase tracking-[0.1em] text-[var(--ab-muted)] audio-settings__eyebrow">
            Engine
          </p>
          <h2 className="m-0 text-[13px] font-bold leading-[1.2] text-[var(--ab-text-bright)] audio-settings__title">
            Audio settings
          </h2>
        </div>
      </header>

      <div
        className="flex min-h-[40px] items-center justify-between gap-[8px] border border-[var(--ab-line)] bg-[var(--ab-stage)] px-[8px] py-[6px] text-[10px] text-[var(--ab-muted)] audio-settings__unavailable"
        role="status"
      >
        <span>Audio settings unavailable.</span>
        {onRetry === undefined ? null : (
          <AbButton
            help="Reload engine state and try loading audio settings again."
            data-testid="audio-retry"
            className="audio-settings__unavailable-retry"
            onClick={onRetry}
          >
            Retry
          </AbButton>
        )}
      </div>
    </section>
  );
}
