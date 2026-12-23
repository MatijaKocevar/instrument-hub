import type { ReactElement } from "react";

import { AbButton } from "../../../ui";

export interface MidiUnavailableProps {
  readonly onRetry?: (() => void) | undefined;
}

export function MidiUnavailable({
  onRetry,
}: MidiUnavailableProps): ReactElement {
  return (
    <section
      className="flex min-w-0 flex-col gap-[8px] bg-[var(--ab-row)] p-0 text-[var(--ab-text)] midi"
      aria-label="MIDI inputs"
      data-testid="midi-panel"
      data-unavailable="true"
    >
      <header className="flex flex-wrap items-center justify-between gap-[6px_8px] border-b border-[var(--ab-line)] pb-[6px] midi__head">
        <div>
          <p className="m-0 mb-[1px] text-[9px] font-bold uppercase tracking-[0.1em] text-[var(--ab-muted)] midi__eyebrow">
            Controllers
          </p>
          <h2 className="m-0 text-[13px] font-bold leading-[1.2] text-[var(--ab-text-bright)] midi__title">
            MIDI
          </h2>
        </div>
      </header>

      <div
        className="flex min-h-[40px] items-center justify-between gap-[8px] border border-[var(--ab-line)] bg-[var(--ab-stage)] px-[8px] py-[6px] text-[10px] text-[var(--ab-muted)] midi__unavailable"
        role="status"
      >
        <span>MIDI inputs unavailable.</span>
        {onRetry === undefined ? null : (
          <AbButton
            help="Reload the MIDI input list."
            data-testid="midi-retry"
            className="midi__retry"
            onClick={onRetry}
          >
            Retry
          </AbButton>
        )}
      </div>
    </section>
  );
}
