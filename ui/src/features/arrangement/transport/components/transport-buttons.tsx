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

const BUTTON_BASE =
  "inline-flex h-[22px] min-w-[22px] flex-none items-center justify-center gap-[3px] border border-transparent bg-transparent px-[4px] text-[11px] leading-none text-[var(--ab-text)] hover:bg-[var(--ab-hover)] hover:text-[var(--ab-text-bright)] disabled:cursor-default disabled:opacity-35 transport-button";

const BUTTON_ACTIVE =
  "!border-[#c57d1c] !bg-[var(--ab-orange)] !text-[#191919] hover:!bg-[var(--ab-orange-bright)] hover:!text-[#191919]";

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
      className="inline-flex h-[22px] items-center gap-[1px] min-w-[0] arrangement-transport-group"
      role="group"
      aria-label="Transport controls"
    >
      <button
        type="button"
        className={BUTTON_BASE}
        data-testid="arrangement-rewind"
        aria-label="Rewind to start"
        title={
          recordingActive
            ? "Stop recording before rewinding"
            : "Return playhead to start (Home)"
        }
        data-help="Move the playhead back to the start of the arrangement."
        disabled={rewindDisabled}
        onClick={onRewind}
      >
        <span aria-hidden="true">⏮</span>
      </button>
      <button
        type="button"
        className={`${BUTTON_BASE} transport-button--play${activePlayback ? ` ${BUTTON_ACTIVE} transport-button--active` : ""}`}
        data-testid="arrangement-play"
        aria-label={activePlayback ? "Stop playback" : "Play"}
        aria-pressed={activePlayback}
        title={playTitle}
        data-help={
          activePlayback
            ? "Pause playback and keep the playhead where it is."
            : "Start or resume playback from the playhead."
        }
        disabled={playDisabled}
        onClick={onTogglePlay}
      >
        <span aria-hidden="true">▶</span>
      </button>
      <button
        type="button"
        className={BUTTON_BASE}
        data-testid="arrangement-stop"
        aria-label={recordingActive ? "Stop recording and finalize" : "Stop"}
        title={
          recordingActive ? "Stop and finalize recording" : "Stop in place"
        }
        data-help={
          recordingActive
            ? "Stop recording and write the captured take into the arrangement."
            : "Stop playback in place without moving the playhead."
        }
        disabled={stopDisabled}
        onClick={onStop}
      >
        <span aria-hidden="true">■</span>
      </button>
      <button
        type="button"
        className={`${BUTTON_BASE} relative transport-button--record${recordingActive ? " !border-[var(--ab-red)] !bg-[#3a1f1f] !text-[var(--ab-red)] hover:!bg-[#4a2525] hover:!text-[var(--ab-red)] transport-button--recording" : ""}`}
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
        data-help={
          recordingActive
            ? "Stop recording and finalize the take."
            : "Record armed tracks from the playhead."
        }
        disabled={recordDisabled}
        onClick={onToggleRecord}
      >
        <span
          className={`block w-[9px] h-[9px] rounded-[999px] [background:var(--ab-red)] ${recordingActive ? "animate-[transport-record-pulse_1s_ease-in-out_infinite] motion-reduce:animate-none" : ""}`}
          aria-hidden="true"
        />
      </button>
      <button
        type="button"
        className={`${BUTTON_BASE} border-l border-l-[var(--ab-line)] ml-[2px] pl-[6px] pr-[6px] text-[10px]${loopEnabled ? ` ${BUTTON_ACTIVE} transport-button--active` : ""}`}
        data-testid="arrangement-loop-toggle"
        aria-label="Toggle loop"
        aria-pressed={loopEnabled}
        title={
          recordingActive ? "Stop recording to change loop" : "Loop on/off (L)"
        }
        data-help="Toggle loop playback over the loop bracket on the timeline."
        disabled={loopDisabled}
        onClick={onToggleLoop}
      >
        <span aria-hidden="true">↻</span>
        <span>Loop</span>
      </button>
    </div>
  );
}
