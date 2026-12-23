import type { ReactElement } from "react";

interface MidiPianoRollBannersProps {
  readonly editingLocked: boolean;
  readonly error: string | null;
  readonly onDismissError: () => void;
}

export function MidiPianoRollBanners({
  editingLocked,
  error,
  onDismissError,
}: MidiPianoRollBannersProps): ReactElement {
  return (
    <>
      {editingLocked ? (
        <p
          className="m-0 flex-none border-y border-[var(--ab-line)] bg-[var(--ab-row)] px-[6px] py-[3px] text-[11px] leading-[1.35] text-[var(--ab-orange-bright)] midi-piano-roll__locked"
          role="status"
          data-testid="piano-roll-locked"
        >
          Recording is active — note editing is locked. Stop recording to edit
          notes.
        </p>
      ) : null}

      {error !== null ? (
        <div
          className="flex flex-none items-center justify-between gap-[8px] border-y border-[var(--ab-line)] bg-[var(--ab-row)] px-[6px] py-[3px] text-[11px] text-[var(--ab-red)] midi-piano-roll__error"
          role="alert"
          data-testid="piano-roll-error"
        >
          <span>{error}</span>
          <button
            type="button"
            className="flex h-[18px] w-[18px] flex-none items-center justify-center border-0 bg-transparent p-0 text-[13px] leading-none text-[var(--ab-muted)] cursor-pointer hover:bg-[var(--ab-hover)] hover:text-[var(--ab-text-bright)] midi-piano-roll__error-dismiss"
            data-testid="piano-roll-error-dismiss"
            data-help="Dismiss this piano roll message."
            aria-label="Dismiss piano roll error"
            onClick={onDismissError}
          >
            ×
          </button>
        </div>
      ) : null}
    </>
  );
}
