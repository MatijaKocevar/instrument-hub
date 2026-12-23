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

const BANNER_CLASS =
  "flex items-center justify-between gap-[var(--ih-space-2)] border border-[var(--ab-yellow)] bg-[#3a3118] p-[4px_8px] text-[11px] text-[var(--ab-yellow)] arrangement-banner";

const BUTTON_CLASS =
  "flex-none h-[22px] border border-[var(--ab-line-soft)] bg-[var(--ab-row)] px-[7px] text-[11px] leading-none text-[var(--ab-text)] hover:border-[var(--ab-orange)] hover:text-[var(--ab-text-bright)] disabled:cursor-default disabled:opacity-45";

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
        className={BANNER_CLASS}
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
          className={BUTTON_CLASS}
          data-testid="recovery-review"
          data-help="Reopen the dialog to restore or discard interrupted recording takes."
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
      className="fixed inset-[0] z-[120] flex items-center justify-center p-[24px] bg-[rgb(0_0_0_/_62%)] recovery-overlay"
      data-testid="recovery-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="recovery-title"
    >
      <div
        ref={modalRef}
        className="flex max-h-[min(70vh,_560px)] w-[min(640px,_100%)] flex-col gap-[10px] overflow-auto border border-[var(--ab-line)] bg-[var(--ab-row)] p-[12px] shadow-[0_4px_16px_rgb(0_0_0_/_55%)] recovery-modal"
        tabIndex={-1}
        aria-describedby="recovery-lede"
      >
        <header className="flex items-start justify-between gap-[12px] border-b border-[var(--ab-line)] pb-[8px] recovery-modal__header">
          <div>
            <h2
              id="recovery-title"
              className="m-[0] text-[13px] font-bold text-[var(--ab-text-bright)] recovery-modal__title"
            >
              Recover interrupted recordings
            </h2>
            <p
              id="recovery-lede"
              className="m-[3px_0_0] text-[11px] leading-[1.4] text-[var(--ab-muted)] recovery-modal__lede"
            >
              These takes were saved to the project spool before the recording
              was interrupted. Restore a take into the arrangement or discard it
              explicitly.
            </p>
          </div>
          <button
            type="button"
            className="flex h-[22px] w-[22px] flex-none items-center justify-center border border-[var(--ab-line)] bg-[var(--ab-row)] text-[15px] leading-none text-[var(--ab-muted)] hover:border-[var(--ab-line-soft)] hover:text-[var(--ab-text-bright)] recovery-modal__close"
            data-testid="recovery-close"
            aria-label="Close recovery dialog"
            title="Close recovery dialog (Esc)"
            data-help="Close the recovery dialog and keep the takes in the spool."
            onClick={() => {
              setClosedKey(key);
            }}
          >
            ×
          </button>
        </header>

        {recordingActive ? (
          <p
            className="m-[0] border border-[var(--ab-yellow)] bg-[#3a3118] p-[5px_8px] text-[11px] leading-[1.4] text-[var(--ab-yellow)] recovery-modal__blocked"
            data-testid="recovery-blocked"
            role="status"
          >
            Stop recording before recovering or discarding takes.
          </p>
        ) : null}

        {error !== null && error.length > 0 ? (
          <p
            className="m-[0] border border-[var(--ab-red)] bg-[#3a1f1f] p-[5px_8px] text-[11px] leading-[1.4] text-[var(--ab-red)] recovery-modal__error"
            role="alert"
            data-testid="recovery-error"
          >
            {error}
          </p>
        ) : null}

        <ul
          className="m-[0] flex list-none flex-col gap-[4px] p-[0] recovery-list"
          data-testid="recovery-list"
        >
          {takes.map((take) => (
            <li
              key={take.takeId}
              className="flex flex-wrap items-center justify-between gap-[8px] border border-[var(--ab-line)] bg-[var(--ab-stage)] p-[8px] recovery-take"
              data-testid="recovery-take"
              data-take-id={take.takeId}
              data-track-id={take.trackId}
              data-length-samples={String(take.lengthSamples)}
              data-recorded-sample-rate={String(take.recordedSampleRate)}
            >
              <div className="flex min-w-[0] flex-col gap-[2px] recovery-take__info">
                <span className="text-[11px] font-bold text-[var(--ab-text-bright)] recovery-take__name">
                  {take.name.length > 0 ? take.name : "Audio Take"}
                </span>
                <span className="text-[10px] text-[var(--ab-muted)] [font-family:var(--ih-mono)] recovery-take__meta">
                  {trackLabel(take, tracks)} · {formatDuration(take)} ·{" "}
                  {String(take.channels)} ch ·{" "}
                  {take.recordedSampleRate.toFixed(0)} Hz
                </span>
                {take.error.length > 0 ? (
                  <span className="text-[10px] text-[var(--ab-red)] recovery-take__error">
                    {take.error}
                  </span>
                ) : null}
              </div>
              <div className="flex flex-wrap gap-[4px] recovery-take__actions">
                <button
                  type="button"
                  className="h-[22px] border border-[#3d6a3d] bg-[#1e3022] px-[7px] text-[10px] text-[var(--ab-green)] hover:border-[var(--ab-orange)] hover:text-[var(--ab-text-bright)] disabled:cursor-default disabled:opacity-45 recovery-take__restore"
                  data-testid="recovery-restore"
                  data-help="Restore this spooled take into the arrangement as a clip."
                  disabled={busy || recordingActive}
                  onClick={() => {
                    void onRecover(take.takeId);
                  }}
                >
                  Restore to arrangement
                </button>
                <button
                  type="button"
                  className="h-[22px] border border-[#6a3333] bg-[#3a1f1f] px-[7px] text-[10px] text-[var(--ab-red)] hover:border-[var(--ab-red)] hover:text-[var(--ab-text-bright)] disabled:cursor-default disabled:opacity-45 recovery-take__discard"
                  data-testid="recovery-discard"
                  data-help="Permanently discard this spooled take."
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

        <footer className="flex flex-wrap justify-end gap-[4px] recovery-modal__footer">
          <button
            type="button"
            className={BUTTON_CLASS}
            data-testid="recovery-reload"
            data-help="Reload the list of recoverable takes from the project spool."
            disabled={loading}
            onClick={onReload}
          >
            Refresh spool
          </button>
          <button
            type="button"
            className={BUTTON_CLASS}
            data-testid="recovery-close-footer"
            data-help="Close the recovery dialog and review the takes later."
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
