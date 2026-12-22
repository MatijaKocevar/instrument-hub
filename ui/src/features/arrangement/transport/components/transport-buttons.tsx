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
      className="inline-flex items-center gap-[3px] min-w-[0] p-[2px_4px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-inset)] arrangement-transport-group"
      role="group"
      aria-label="Transport controls"
    >
      <button
        type="button"
        className="inline-flex items-center justify-center gap-[4px] min-w-[30px] min-h-[28px] p-[2px_7px] [border:1px_solid_transparent] rounded-[4px] [background:transparent] text-[var(--ih-text)] [font:inherit] text-[12px] font-semibold leading-[1] cursor-pointer [&:hover:not(:disabled)]:[border-color:var(--ih-border-strong)] [&:hover:not(:disabled)]:[background:var(--ih-panel-hover)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:outline-offset-[1px] [&:disabled]:opacity-[0.38] [&:disabled]:cursor-default transport-button"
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
        className={`inline-flex items-center justify-center gap-[4px] min-w-[30px] min-h-[28px] p-[2px_7px] [border:1px_solid_transparent] rounded-[4px] [background:transparent] text-[var(--ih-text)] [font:inherit] text-[12px] font-semibold leading-[1] cursor-pointer [&:hover:not(:disabled)]:[border-color:var(--ih-border-strong)] [&:hover:not(:disabled)]:[background:var(--ih-panel-hover)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:outline-offset-[1px] [&:disabled]:opacity-[0.38] [&:disabled]:cursor-default transport-button [&.transport-button--active]:[border-color:var(--ih-success)] [&.transport-button--active]:[background:var(--ih-success-soft)] [&.transport-button--active]:text-[#c9ecc9] transport-button--play${activePlayback ? " [border-color:var(--ih-accent)] [background:var(--ih-accent-soft)] text-[var(--ih-accent-bright)] transport-button--active" : ""}`}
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
        className="inline-flex items-center justify-center gap-[4px] min-w-[30px] min-h-[28px] p-[2px_7px] [border:1px_solid_transparent] rounded-[4px] [background:transparent] text-[var(--ih-text)] [font:inherit] text-[12px] font-semibold leading-[1] cursor-pointer [&:hover:not(:disabled)]:[border-color:var(--ih-border-strong)] [&:hover:not(:disabled)]:[background:var(--ih-panel-hover)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:outline-offset-[1px] [&:disabled]:opacity-[0.38] [&:disabled]:cursor-default transport-button"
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
        className={`inline-flex items-center justify-center gap-[4px] min-w-[30px] min-h-[28px] p-[2px_7px] [border:1px_solid_transparent] rounded-[4px] [background:transparent] text-[var(--ih-text)] [font:inherit] text-[12px] font-semibold leading-[1] cursor-pointer [&:hover:not(:disabled)]:[border-color:var(--ih-border-strong)] [&:hover:not(:disabled)]:[background:var(--ih-panel-hover)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:outline-offset-[1px] [&:disabled]:opacity-[0.38] [&:disabled]:cursor-default transport-button relative transport-button--record${recordingActive ? " [border-color:var(--ih-danger)] [background:var(--ih-danger-soft)] transport-button--recording" : ""}`}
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
        <span
          className="w-[11px] h-[11px] [border:1px_solid_var(--ih-danger)] rounded-[999px] [background:var(--ih-danger)] [.transport-button--recording_&]:[background:#ff7b7b] [.transport-button--recording_&]:shadow-[0_0_8px_rgb(217_97_97_/_80%)] [.transport-button--recording_&]:animate-[transport-record-pulse_1s_ease-in-out_infinite] motion-reduce:[.transport-button--recording_&]:animate-none transport-button__record-dot"
          aria-hidden="true"
        />
      </button>
      <button
        type="button"
        className={`inline-flex items-center justify-center gap-[4px] min-w-[30px] min-h-[28px] p-[2px_7px] [border:1px_solid_transparent] rounded-[4px] [background:transparent] text-[var(--ih-text)] [font:inherit] text-[12px] font-semibold leading-[1] cursor-pointer [&:hover:not(:disabled)]:[border-color:var(--ih-border-strong)] [&:hover:not(:disabled)]:[background:var(--ih-panel-hover)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:outline-offset-[1px] [&:disabled]:opacity-[0.38] [&:disabled]:cursor-default transport-button p-[2px_8px] text-[11px] font-medium transport-button--text${loopEnabled ? " [border-color:var(--ih-accent)] [background:var(--ih-accent-soft)] text-[var(--ih-accent-bright)] transport-button--active" : ""}`}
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
