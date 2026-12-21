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
          className="midi-piano-roll__locked"
          role="status"
          data-testid="piano-roll-locked"
        >
          Recording is active — note editing is locked. Stop recording to edit
          notes.
        </p>
      ) : null}

      {error !== null ? (
        <div
          className="midi-piano-roll__error"
          role="alert"
          data-testid="piano-roll-error"
        >
          <span>{error}</span>
          <button
            type="button"
            className="midi-piano-roll__error-dismiss"
            data-testid="piano-roll-error-dismiss"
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
