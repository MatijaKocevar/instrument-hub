import type { ReactElement } from "react";

interface TransportButtonsProps {
  readonly playing: boolean;
  readonly countingIn: boolean;
  readonly canPlay: boolean;
  readonly playDisabledReason: string;
  readonly recordingActive: boolean;
  readonly recordingState: string;
  readonly recordBusy: boolean;
  readonly loopEnabled: boolean;
  readonly disabled: boolean;
  readonly onTogglePlay: () => void;
  readonly onStop: () => void;
  readonly onRewind: () => void;
  readonly onToggleRecord: () => void;
  readonly onToggleLoop: () => void;
}

export function TransportButtons({
  playing,
  countingIn,
  canPlay,
  playDisabledReason,
  recordingActive,
  recordingState,
  recordBusy,
  loopEnabled,
  disabled,
  onTogglePlay,
  onStop,
  onRewind,
  onToggleRecord,
  onToggleLoop,
}: TransportButtonsProps): ReactElement {
  const activePlayback = playing || countingIn;
  const playDisabled = disabled || (!activePlayback && !canPlay);
  const stopDisabled = disabled || (!activePlayback && !recordingActive);
  const recordDisabled =
    disabled || recordBusy || recordingState === "finalizing";
  const playTitle =
    playDisabled && !activePlayback
      ? playDisabledReason.length > 0
        ? playDisabledReason
        : "Arrangement engine is not ready"
      : activePlayback
        ? "Stop playback (Space)"
        : "Play (Space)";

  return (
    <div
      className="arrangement-transport-group"
      role="group"
      aria-label="Transport controls"
    >
      <button
        type="button"
        className="transport-button"
        data-testid="arrangement-rewind"
        aria-label="Rewind to start"
        title="Return playhead to start (Home)"
        disabled={disabled}
        onClick={onRewind}
      >
        <span aria-hidden="true">⏮</span>
      </button>
      <button
        type="button"
        className={`transport-button transport-button--play${activePlayback ? " transport-button--active" : ""}`}
        data-testid="arrangement-play"
        aria-label={activePlayback ? "Stop playback" : "Play"}
        aria-pressed={activePlayback}
        title={playTitle}
        disabled={playDisabled}
        onClick={onTogglePlay}
      >
        <span aria-hidden="true">{activePlayback ? "⏹" : "▶"}</span>
      </button>
      <button
        type="button"
        className="transport-button"
        data-testid="arrangement-stop"
        aria-label="Stop"
        title="Stop in place"
        disabled={stopDisabled}
        onClick={onStop}
      >
        <span aria-hidden="true">■</span>
      </button>
      <button
        type="button"
        className={`transport-button transport-button--record${recordingActive ? " transport-button--recording" : ""}`}
        data-testid="arrangement-record"
        data-recording={recordingActive ? "true" : "false"}
        data-recording-state={recordingState}
        aria-label={recordingActive ? "Stop recording" : "Record"}
        aria-pressed={recordingActive}
        title={
          recordingActive
            ? "Stop recording (R)"
            : "Record (R) — arm tracks to capture"
        }
        disabled={recordDisabled}
        onClick={onToggleRecord}
      >
        <span className="transport-button__record-dot" aria-hidden="true" />
      </button>
      <button
        type="button"
        className={`transport-button transport-button--text${loopEnabled ? " transport-button--active" : ""}`}
        data-testid="arrangement-loop-toggle"
        aria-label="Toggle loop"
        aria-pressed={loopEnabled}
        title="Loop on/off (L)"
        disabled={disabled}
        onClick={onToggleLoop}
      >
        <span aria-hidden="true">↻</span>
        <span>Loop</span>
      </button>
    </div>
  );
}
