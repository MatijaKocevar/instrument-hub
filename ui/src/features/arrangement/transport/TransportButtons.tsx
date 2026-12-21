import type { ReactElement } from "react";

interface TransportButtonsProps {
  readonly playing: boolean;
  readonly countingIn: boolean;
  readonly canPlay: boolean;
  readonly playDisabledReason: string;
  readonly recordingActive: boolean;
  readonly recordingState: string;
  readonly recordBusy: boolean;
  readonly recordDisabledReason: string | null;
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
  recordDisabledReason,
  loopEnabled,
  disabled,
  onTogglePlay,
  onStop,
  onRewind,
  onToggleRecord,
  onToggleLoop,
}: TransportButtonsProps): ReactElement {
  const activePlayback = playing || countingIn;
  const finalizing = recordingState === "finalizing";
  const transitioning = recordBusy || finalizing;
  const playDisabled =
    disabled ||
    (transitioning && activePlayback) ||
    (!activePlayback && !canPlay);
  const stopDisabled =
    disabled || transitioning || (!activePlayback && !recordingActive);
  const recordDisabled =
    disabled ||
    transitioning ||
    (!recordingActive && recordDisabledReason !== null);
  const rewindDisabled = disabled || transitioning || recordingActive;
  const loopDisabled = disabled || transitioning || recordingActive;
  const playTitle =
    playDisabled && !activePlayback
      ? playDisabledReason.length > 0
        ? playDisabledReason
        : "Arrangement engine is not ready"
      : recordingActive
        ? "Stop and finalize recording (Space)"
        : activePlayback
          ? "Stop playback (Space)"
          : "Play (Space)";
  const recordTitle = finalizing
    ? "Finalizing recording…"
    : recordBusy
      ? "Recording transition in progress…"
      : recordingActive
        ? "Stop recording (R)"
        : (recordDisabledReason ?? "Record (R) — arm tracks to capture");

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
        title={
          recordingActive
            ? "Stop recording before rewinding"
            : "Return playhead to start (Home)"
        }
        disabled={rewindDisabled}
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
        aria-label={recordingActive ? "Stop recording and finalize" : "Stop"}
        title={
          recordingActive ? "Stop and finalize recording" : "Stop in place"
        }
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
        data-busy={recordBusy ? "true" : "false"}
        data-finalizing={finalizing ? "true" : "false"}
        data-disabled-reason={
          !recordingActive ? (recordDisabledReason ?? "") : ""
        }
        aria-label={recordingActive ? "Stop recording" : "Record"}
        aria-pressed={recordingActive}
        title={recordTitle}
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
        title={
          recordingActive ? "Stop recording to change loop" : "Loop on/off (L)"
        }
        disabled={loopDisabled}
        onClick={onToggleLoop}
      >
        <span aria-hidden="true">↻</span>
        <span>Loop</span>
      </button>
    </div>
  );
}
