import { useRef, useState } from "react";
import type { ReactElement } from "react";

import type { ControlSpoolState, ControlSpoolTake } from "../../api/client";
import type { ArrangementLaneTrack } from "./arrangementTypes";
import { useDialogFocus } from "./useDialogFocus";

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
        className="arrangement-banner arrangement-banner--recovery"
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
          className="arrangement-banner__button"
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
      className="recovery-overlay"
      data-testid="recovery-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="recovery-title"
    >
      <div
        ref={modalRef}
        className="recovery-modal"
        tabIndex={-1}
        aria-describedby="recovery-lede"
      >
        <header className="recovery-modal__header">
          <div>
            <h2 id="recovery-title" className="recovery-modal__title">
              Recover interrupted recordings
            </h2>
            <p id="recovery-lede" className="recovery-modal__lede">
              These takes were saved to the project spool before the recording
              was interrupted. Restore a take into the arrangement or discard it
              explicitly.
            </p>
          </div>
          <button
            type="button"
            className="recovery-modal__close"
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
            className="recovery-modal__blocked"
            data-testid="recovery-blocked"
            role="status"
          >
            Stop recording before recovering or discarding takes.
          </p>
        ) : null}

        {error !== null && error.length > 0 ? (
          <p
            className="recovery-modal__error"
            role="alert"
            data-testid="recovery-error"
          >
            {error}
          </p>
        ) : null}

        <ul className="recovery-list" data-testid="recovery-list">
          {takes.map((take) => (
            <li
              key={take.takeId}
              className="recovery-take"
              data-testid="recovery-take"
              data-take-id={take.takeId}
              data-track-id={take.trackId}
              data-length-samples={String(take.lengthSamples)}
              data-recorded-sample-rate={String(take.recordedSampleRate)}
            >
              <div className="recovery-take__info">
                <span className="recovery-take__name">
                  {take.name.length > 0 ? take.name : "Audio Take"}
                </span>
                <span className="recovery-take__meta">
                  {trackLabel(take, tracks)} · {formatDuration(take)} ·{" "}
                  {String(take.channels)} ch ·{" "}
                  {take.recordedSampleRate.toFixed(0)} Hz
                </span>
                {take.error.length > 0 ? (
                  <span className="recovery-take__error">{take.error}</span>
                ) : null}
              </div>
              <div className="recovery-take__actions">
                <button
                  type="button"
                  className="recovery-take__restore"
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
                  className="recovery-take__discard"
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

        <footer className="recovery-modal__footer">
          <button
            type="button"
            className="recovery-modal__secondary"
            data-testid="recovery-reload"
            disabled={loading}
            onClick={onReload}
          >
            Refresh spool
          </button>
          <button
            type="button"
            className="recovery-modal__secondary"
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
