import type { ReactElement } from "react";

export interface MidiUnavailableProps {
  readonly onRetry?: (() => void) | undefined;
}

export function MidiUnavailable({
  onRetry,
}: MidiUnavailableProps): ReactElement {
  return (
    <section
      className="flex flex-col gap-[var(--ih-space-3)] p-[0] [border:0] rounded-[0] [background:transparent] text-[var(--ih-text)] midi"
      aria-label="MIDI inputs"
      data-testid="midi-panel"
      data-unavailable="true"
    >
      <header className="flex flex-wrap items-start justify-between gap-[var(--ih-space-2)] pb-[var(--ih-space-3)] [border-bottom:1px_solid_var(--ih-border)] midi__head">
        <div>
          <p className="m-[0_0_2px] text-[var(--ih-muted)] text-[12px] font-bold tracking-[0.12em] uppercase midi__eyebrow">
            Controllers
          </p>
          <h2 className="m-[0] text-[var(--ih-text-bright)] text-[18px] font-semibold midi__title">
            MIDI
          </h2>
        </div>
      </header>

      <div
        className="flex items-center justify-between gap-[var(--ih-space-2)] min-h-[5rem] p-[var(--ih-space-2)] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-panel)] text-[var(--ih-muted)] text-[13px] midi__unavailable"
        role="status"
      >
        <span>MIDI inputs unavailable.</span>
        {onRetry === undefined ? null : (
          <button
            className="min-h-[32px] p-[2px_10px] [border:1px_solid_var(--ih-border-strong)] rounded-[var(--ih-radius-sm)] [background:var(--ih-panel-raised)] text-[var(--ih-text)] [font:inherit] text-[12px] cursor-pointer [&:hover]:[border-color:var(--ih-accent)] [&:hover]:[background:var(--ih-panel-hover)] [&:hover]:text-[var(--ih-text-bright)] midi__retry"
            type="button"
            data-testid="midi-retry"
            onClick={onRetry}
          >
            Retry
          </button>
        )}
      </div>
    </section>
  );
}
