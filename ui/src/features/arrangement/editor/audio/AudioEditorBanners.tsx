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
          className="audio-waveform-editor__locked"
          role="status"
          data-testid="audio-editor-locked"
        >
          Recording is active — audio clip editing is locked. Stop recording to
          edit waveform, trims, fades or gain.
        </p>
      ) : null}

      {error !== null ? (
        <div
          className="audio-waveform-editor__error"
          role="alert"
          data-testid="audio-editor-error"
        >
          <span>{error}</span>
          <button
            type="button"
            className="audio-waveform-editor__error-dismiss"
            data-testid="audio-editor-error-dismiss"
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
