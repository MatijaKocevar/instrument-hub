import type { ReactElement } from "react";

import type { AudioWaveState } from "./audioWaveState";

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
      className={`audio-waveform-editor__placeholder audio-waveform-editor__placeholder--${waveState.kind}`}
      data-testid="audio-editor-waveform-placeholder"
      data-state={waveState.kind}
      role={isError ? "alert" : "status"}
    >
      <p className="audio-waveform-editor__placeholder-title">
        {waveState.message}
      </p>
      <p className="audio-waveform-editor__placeholder-detail">
        {waveState.detail}
      </p>
      {isError ? (
        <button
          type="button"
          className="audio-waveform-editor__button"
          data-testid="audio-editor-waveform-retry"
          onClick={onRetry}
        >
          Retry peaks
        </button>
      ) : null}
    </div>
  );
}
