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
          className="flex-none m-[0] p-[4px_10px] [border-top:1px_solid_rgb(214_166_60_/_45%)] [border-bottom:1px_solid_rgb(214_166_60_/_45%)] [background:var(--ih-warning-soft)] text-[#e8cf97] text-[10px] leading-[1.35] audio-waveform-editor__locked"
          role="status"
          data-testid="audio-editor-locked"
        >
          Recording is active — audio clip editing is locked. Stop recording to
          edit waveform, trims, fades or gain.
        </p>
      ) : null}

      {error !== null ? (
        <div
          className="flex flex-none items-center justify-between gap-[8px] p-[4px_10px] [border-top:1px_solid_rgb(217_97_97_/_55%)] [border-bottom:1px_solid_rgb(217_97_97_/_55%)] [background:var(--ih-danger-soft)] text-[#efb0b0] text-[10px] audio-waveform-editor__error"
          role="alert"
          data-testid="audio-editor-error"
        >
          <span>{error}</span>
          <button
            type="button"
            className="flex-none p-[0_5px] [border:0] rounded-[3px] [background:transparent] text-[inherit] [font:inherit] text-[13px] leading-[1] cursor-pointer [&:hover]:[background:rgb(255_255_255_/_10%)] audio-waveform-editor__error-dismiss"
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
