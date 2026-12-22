import { useRef, useState } from "react";
import type { ReactElement } from "react";

import type { ControlSpoolState, ControlSpoolTake } from "../../../api/client";
import type { ArrangementLaneTrack } from "../types/arrangement-types";
import { useDialogFocus } from "../hooks/use-dialog-focus";

interface RecoveryPromptProps {
  readonly spool: ControlSpoolState | null;
  readonly loading: boolean;
  readonly error: string | null;
  readonly busyTakeId: string | null;
  readonly tracks: readonly ArrangementLaneTrack[];
  readonly recordingActive: boolean;
  readonly onRecover: (takeId: string) => Promise<boolean>;
  readonly onDiscard: (takeId: string) => Promise<boolean>;
  readonly onReload: () => void;
}

function formatDuration(take: ControlSpoolTake): string {
  if (take.recordedSampleRate <= 0 || take.lengthSamples <= 0) return "0.0 s";

  return `${(take.lengthSamples / take.recordedSampleRate).toFixed(1)} s`;
}

function trackLabel(
  take: ControlSpoolTake,
  tracks: readonly ArrangementLaneTrack[],
): string {
  const found = tracks.find((track) => track.id === take.trackId);

  return (
    found?.name ??
    (take.trackId.length > 0 ? take.trackId : `Slot ${String(take.slot + 1)}`)
  );
}

export function RecoveryPrompt({
  spool,
  loading,
  error,
  busyTakeId,
  tracks,
  recordingActive,
  onRecover,
  onDiscard,
  onReload,
}: RecoveryPromptProps): ReactElement | null {
  const takes = (spool?.takes ?? []).filter((take) => take.recoverable);
  const key = takes
    .map((take) => take.takeId)
    .sort()
    .join("|");
  const [closedKey, setClosedKey] = useState<string | null>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const open = takes.length > 0 && closedKey !== key;

  useDialogFocus(open, modalRef, () => {
    setClosedKey(key);
  });

  if (takes.length === 0) return null;

  if (closedKey === key) {
    return (
      <div
        className="flex items-center justify-between gap-[var(--ih-space-2)] p-[6px_10px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-panel)] text-[var(--ih-muted)] text-[12px] arrangement-banner [border-color:rgb(224_160_60_/_45%)] [background:var(--ih-warning-soft)] text-[var(--ih-warning-text)] arrangement-banner--recovery"
        role="status"
        data-testid="arrangement-recovery-prompt"
        data-recoverable-takes={takes.length}
      >
        <span>
          {String(takes.length)} interrupted recording take
          {takes.length === 1 ? "" : "s"} can be recovered from the project
          spool.
        </span>
        <button
          type="button"
          className="flex-none min-h-[26px] p-[2px_9px] [border:1px_solid_var(--ih-border-strong)] rounded-[4px] [background:var(--ih-panel-raised)] text-[var(--ih-text)] [font:inherit] text-[11px] cursor-pointer [&:hover]:[border-color:var(--ih-accent)] [&:hover]:text-[var(--ih-text-bright)] arrangement-banner__button"
          data-testid="recovery-review"
          onClick={() => {
            setClosedKey(null);
          }}
        >
          Review recovery
        </button>
      </div>
    );
  }

  const busy = busyTakeId !== null || loading;

  return (
    <div
      className="fixed inset-[0] z-[120] flex items-center justify-center p-[24px] [background:rgb(8_8_10_/_68%)] recovery-overlay"
      data-testid="recovery-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="recovery-title"
    >
      <div
        ref={modalRef}
        className="flex flex-col gap-[12px] w-[min(640px,_100%)] max-h-[min(70vh,_560px)] p-[16px] [border:1px_solid_rgb(224_160_60_/_45%)] rounded-[var(--ih-radius)] [background:var(--ih-panel)] shadow-[var(--ih-popover-shadow)] overflow-auto recovery-modal"
        tabIndex={-1}
        aria-describedby="recovery-lede"
      >
        <header className="flex items-start justify-between gap-[12px] recovery-modal__header">
          <div>
            <h2
              id="recovery-title"
              className="m-[0] text-[var(--ih-text-bright)] text-[16px] font-semibold recovery-modal__title"
            >
              Recover interrupted recordings
            </h2>
            <p
              id="recovery-lede"
              className="m-[4px_0_0] text-[var(--ih-muted)] text-[12px] leading-[1.45] recovery-modal__lede"
            >
              These takes were saved to the project spool before the recording
              was interrupted. Restore a take into the arrangement or discard it
              explicitly.
            </p>
          </div>
          <button
            type="button"
            className="flex-none w-[28px] h-[28px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:transparent] text-[var(--ih-muted)] text-[18px] leading-[1] cursor-pointer [&:hover]:[border-color:var(--ih-border-strong)] [&:hover]:text-[var(--ih-text-bright)] recovery-modal__close"
            data-testid="recovery-close"
            aria-label="Close recovery dialog"
            title="Close recovery dialog (Esc)"
            onClick={() => {
              setClosedKey(key);
            }}
          >
            ×
          </button>
        </header>

        {recordingActive ? (
          <p
            className="m-[0] p-[7px_9px] rounded-[var(--ih-radius-sm)] text-[12px] leading-[1.4] [border:1px_solid_rgb(214_166_60_/_45%)] [background:var(--ih-warning-soft)] text-[var(--ih-warning-text)] recovery-modal__blocked"
            data-testid="recovery-blocked"
            role="status"
          >
            Stop recording before recovering or discarding takes.
          </p>
        ) : null}

        {error !== null && error.length > 0 ? (
          <p
            className="m-[0] p-[7px_9px] rounded-[var(--ih-radius-sm)] text-[12px] leading-[1.4] [border:1px_solid_rgb(217_97_97_/_50%)] [background:var(--ih-danger-soft)] text-[var(--ih-danger-text)] recovery-modal__error"
            role="alert"
            data-testid="recovery-error"
          >
            {error}
          </p>
        ) : null}

        <ul
          className="flex flex-col gap-[8px] m-[0] p-[0] [list-style:none] recovery-list"
          data-testid="recovery-list"
        >
          {takes.map((take) => (
            <li
              key={take.takeId}
              className="flex flex-wrap items-center justify-between gap-[10px] p-[10px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-inset)] recovery-take"
              data-testid="recovery-take"
              data-take-id={take.takeId}
              data-track-id={take.trackId}
              data-length-samples={String(take.lengthSamples)}
              data-recorded-sample-rate={String(take.recordedSampleRate)}
            >
              <div className="flex flex-col gap-[3px] min-w-[0] recovery-take__info">
                <span className="text-[var(--ih-text-bright)] text-[13px] font-semibold recovery-take__name">
                  {take.name.length > 0 ? take.name : "Audio Take"}
                </span>
                <span className="text-[11px] text-[var(--ih-muted)] [font-family:var(--ih-mono)] recovery-take__meta">
                  {trackLabel(take, tracks)} · {formatDuration(take)} ·{" "}
                  {String(take.channels)} ch ·{" "}
                  {take.recordedSampleRate.toFixed(0)} Hz
                </span>
                {take.error.length > 0 ? (
                  <span className="text-[11px] text-[var(--ih-danger-text)] recovery-take__error">
                    {take.error}
                  </span>
                ) : null}
              </div>
              <div className="flex flex-wrap gap-[6px] recovery-take__actions">
                <button
                  type="button"
                  className="min-h-[28px] p-[3px_10px] [border:1px_solid_var(--ih-border-strong)] rounded-[4px] [background:var(--ih-success-soft)] text-[var(--ih-success-text)] [font:inherit] text-[12px] cursor-pointer [border-color:rgb(121_188_121_/_55%)] [&:hover:not(:disabled)]:[border-color:var(--ih-accent)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:disabled]:opacity-[0.45] [&:disabled]:cursor-default recovery-take__restore"
                  data-testid="recovery-restore"
                  disabled={busy || recordingActive}
                  onClick={() => {
                    void onRecover(take.takeId);
                  }}
                >
                  Restore to arrangement
                </button>
                <button
                  type="button"
                  className="min-h-[28px] p-[3px_10px] [border:1px_solid_var(--ih-border-strong)] rounded-[4px] [background:var(--ih-panel-raised)] text-[var(--ih-danger-text)] [font:inherit] text-[12px] cursor-pointer [border-color:rgb(217_97_97_/_45%)] [&:hover:not(:disabled)]:[border-color:var(--ih-accent)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:disabled]:opacity-[0.45] [&:disabled]:cursor-default recovery-take__discard"
                  data-testid="recovery-discard"
                  disabled={busy || recordingActive}
                  onClick={() => {
                    void onDiscard(take.takeId);
                  }}
                >
                  Discard
                </button>
              </div>
            </li>
          ))}
        </ul>

        <footer className="flex flex-wrap gap-[6px] justify-end recovery-modal__footer">
          <button
            type="button"
            className="min-h-[28px] p-[3px_10px] [border:1px_solid_var(--ih-border-strong)] rounded-[4px] [background:var(--ih-panel-raised)] text-[var(--ih-text)] [font:inherit] text-[12px] cursor-pointer [&:hover:not(:disabled)]:[border-color:var(--ih-accent)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:disabled]:opacity-[0.45] [&:disabled]:cursor-default recovery-modal__secondary"
            data-testid="recovery-reload"
            disabled={loading}
            onClick={onReload}
          >
            Refresh spool
          </button>
          <button
            type="button"
            className="min-h-[28px] p-[3px_10px] [border:1px_solid_var(--ih-border-strong)] rounded-[4px] [background:var(--ih-panel-raised)] text-[var(--ih-text)] [font:inherit] text-[12px] cursor-pointer [&:hover:not(:disabled)]:[border-color:var(--ih-accent)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:disabled]:opacity-[0.45] [&:disabled]:cursor-default recovery-modal__secondary"
            data-testid="recovery-close-footer"
            onClick={() => {
              setClosedKey(key);
            }}
          >
            Remind later
          </button>
        </footer>
      </div>
    </div>
  );
}
