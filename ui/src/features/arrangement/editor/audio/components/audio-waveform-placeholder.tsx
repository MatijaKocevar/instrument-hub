import { variantClass } from "../../../../../class-variants";
import type { ReactElement } from "react";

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
      className={`z-[9] flex flex-col items-center gap-[5px] col-[2] row-[2] self-center justify-self-center max-w-[min(420px,_calc(100%_-_32px))] p-[10px_14px] [border:1px_dashed_var(--ih-border-strong)] rounded-[var(--ih-radius-sm)] [background:rgb(22_22_22_/_88%)] text-center pointer-events-none audio-waveform-editor__placeholder ${variantClass("audio-waveform-editor__placeholder--", waveState.kind)} audio-waveform-editor__placeholder--${waveState.kind}`}
      data-testid="audio-editor-waveform-placeholder"
      data-state={waveState.kind}
      role={isError ? "alert" : "status"}
    >
      <p className="m-[0] text-[var(--ih-text-bright)] text-[12px] font-semibold audio-waveform-editor__placeholder-title">
        {waveState.message}
      </p>
      <p className="m-[0] text-[var(--ih-muted)] text-[10px] leading-[1.4] [overflow-wrap:anywhere] audio-waveform-editor__placeholder-detail">
        {waveState.detail}
      </p>
      {isError ? (
        <button
          type="button"
          className="min-h-[23px] p-[1px_7px] [border:1px_solid_var(--ih-border-strong)] rounded-[4px] [background:var(--ih-panel-raised)] text-[var(--ih-text)] [font:inherit] text-[10px] font-semibold cursor-pointer [&:hover:not(:disabled)]:[border-color:var(--ih-accent)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:outline-offset-[1px] [&:disabled]:opacity-[0.4] [&:disabled]:cursor-not-allowed [.audio-waveform-editor\_\_placeholder_&]:pointer-events-auto audio-waveform-editor__button"
          data-testid="audio-editor-waveform-retry"
          onClick={onRetry}
        >
          Retry peaks
        </button>
      ) : null}
    </div>
  );
}
