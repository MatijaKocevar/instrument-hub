import type { ReactElement } from "react";

interface AudioEditorBannersProps {
  readonly editingLocked: boolean;
  readonly error: string | null;
  readonly onDismissError: () => void;
}

export function AudioEditorBanners({
  editingLocked,
  error,
  onDismissError,
}: AudioEditorBannersProps): ReactElement {
  return (
    <>
      {editingLocked ? (
        <p
          className="m-0 flex-none border-y border-[var(--ab-line)] bg-[var(--ab-row)] px-[6px] py-[3px] text-[11px] leading-[1.35] text-[var(--ab-orange-bright)] audio-waveform-editor__locked"
          role="status"
          data-testid="audio-editor-locked"
        >
          Recording is active — audio clip editing is locked. Stop recording to
          edit waveform, trims, fades or gain.
        </p>
      ) : null}

      {error !== null ? (
        <div
          className="flex flex-none items-center justify-between gap-[8px] border-y border-[var(--ab-line)] bg-[var(--ab-row)] px-[6px] py-[3px] text-[11px] text-[var(--ab-red)] audio-waveform-editor__error"
          role="alert"
          data-testid="audio-editor-error"
        >
          <span>{error}</span>
          <button
            type="button"
            className="flex h-[18px] w-[18px] flex-none items-center justify-center border-0 bg-transparent p-0 text-[13px] leading-none text-[var(--ab-muted)] cursor-pointer hover:bg-[var(--ab-hover)] hover:text-[var(--ab-text-bright)] audio-waveform-editor__error-dismiss"
            data-testid="audio-editor-error-dismiss"
            data-help="Dismiss this waveform editor message."
            aria-label="Dismiss waveform editor error"
            onClick={onDismissError}
          >
            ×
          </button>
        </div>
      ) : null}
    </>
  );
}
