import type { ReactElement } from "react";

import { AB_BUTTON, cx } from "../../../../../ui";
import type { AudioWaveState } from "../utils/audio-wave-state";

interface AudioWaveformPlaceholderProps {
  readonly waveState: AudioWaveState;
  readonly onRetry: () => void;
}

export function AudioWaveformPlaceholder({
  waveState,
  onRetry,
}: AudioWaveformPlaceholderProps): ReactElement {
  const isError = waveState.kind === "error";

  return (
    <div
      className={`z-[9] col-[2] row-[2] flex max-w-[min(420px,_calc(100%_-_32px))] flex-col items-center gap-[5px] self-center justify-self-center border bg-[var(--ab-row)] p-[10px_14px] text-center pointer-events-none audio-waveform-editor__placeholder audio-waveform-editor__placeholder--${waveState.kind} ${isError ? "[border-color:var(--ab-red)]" : "border-[var(--ab-line)]"}`}
      data-testid="audio-editor-waveform-placeholder"
      data-state={waveState.kind}
      role={isError ? "alert" : "status"}
    >
      <p className="m-0 text-[11px] font-bold text-[var(--ab-text-bright)] audio-waveform-editor__placeholder-title">
        {waveState.message}
      </p>
      <p className="m-0 text-[10px] leading-[1.4] text-[var(--ab-muted)] [overflow-wrap:anywhere] audio-waveform-editor__placeholder-detail">
        {waveState.detail}
      </p>
      {isError ? (
        <button
          type="button"
          className={cx(
            AB_BUTTON,
            "pointer-events-auto audio-waveform-editor__button",
          )}
          data-testid="audio-editor-waveform-retry"
          data-help="Retry loading the waveform peaks for this clip."
          onClick={onRetry}
        >
          Retry peaks
        </button>
      ) : null}
    </div>
  );
}
