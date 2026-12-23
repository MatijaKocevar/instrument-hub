import type { ReactElement } from "react";

import type { ConnectionPhase } from "../../../state/types/snapshot";
import type { ArrangementEngineSummary } from "../types/arrangement-types";

interface ArrangementStatusProps {
  readonly engine: ArrangementEngineSummary;
  readonly connectionPhase: ConnectionPhase;
  readonly live: boolean;
  readonly loading: boolean;
  readonly error: string | null;
  readonly loaded: boolean;
  readonly totalClips: number;
  readonly onRetry: () => void;
}

export function ArrangementStatus({
  engine,
  connectionPhase,
  live,
  loading,
  error,
  loaded,
  totalClips,
  onRetry,
}: ArrangementStatusProps): ReactElement | null {
  const engineFailed = engine.state === "error";
  const warming =
    engine.active &&
    !engine.ready &&
    engine.state !== "error" &&
    engine.state !== "warming";
  const warmingState = engine.state === "warming" && !loading;
  const activating = !engine.active && !engineFailed && !loading;
  const offline = connectionPhase === "offline";
  const connecting =
    connectionPhase === "idle" || connectionPhase === "connecting";
  const polling = connectionPhase === "ready" && !live;

  const showWarming = warming || warmingState;

  if (
    error === null &&
    !loading &&
    !engineFailed &&
    !showWarming &&
    !activating &&
    !(loaded && totalClips === 0) &&
    !offline &&
    !connecting &&
    !polling
  )
    return null;

  return (
    <div
      className="flex flex-col gap-[4px] arrangement-status"
      data-testid="arrangement-status"
      data-connection={connectionPhase}
      data-live={live ? "true" : "false"}
    >
      {offline ? (
        <div
          className="flex items-center justify-between gap-[6px] border border-[var(--ab-red)] bg-[#3a1f1f] px-[7px] py-[3px] text-[11px] text-[var(--ab-red)] arrangement-banner arrangement-banner--error"
          role="alert"
          data-testid="arrangement-offline"
        >
          <span>
            Engine API disconnected — reconnecting. Controls stay locked until
            the connection returns.
          </span>
        </div>
      ) : null}

      {connecting ? (
        <div
          className="flex items-center justify-between gap-[6px] border border-[var(--ab-line)] bg-[var(--ab-stage)] px-[7px] py-[3px] text-[11px] text-[var(--ab-muted)] arrangement-banner"
          role="status"
          data-testid="arrangement-connecting"
        >
          Connecting to the engine…
        </div>
      ) : null}

      {polling ? (
        <div
          className="flex items-center justify-between gap-[6px] border border-[var(--ab-yellow)] bg-[#3a3118] px-[7px] py-[3px] text-[11px] text-[var(--ab-yellow)] arrangement-banner arrangement-banner--warming"
          role="status"
          data-testid="arrangement-live-offline"
        >
          Live updates disconnected — checking for changes every 2 seconds.
        </div>
      ) : null}

      {error !== null ? (
        <div
          className="flex items-center justify-between gap-[6px] border border-[var(--ab-red)] bg-[#3a1f1f] px-[7px] py-[3px] text-[11px] text-[var(--ab-red)] arrangement-banner arrangement-banner--error"
          role="alert"
          data-testid="arrangement-error"
        >
          <span>{error}</span>
          <button
            type="button"
            className="h-[22px] flex-none border border-[var(--ab-line-soft)] bg-[var(--ab-row)] px-[7px] text-[11px] leading-none text-[var(--ab-text)] cursor-pointer hover:border-[var(--ab-orange)] hover:text-[var(--ab-text-bright)] arrangement-banner__button"
            data-testid="arrangement-retry"
            onClick={onRetry}
          >
            Retry
          </button>
        </div>
      ) : null}

      {engineFailed ? (
        <div
          className="flex items-center justify-between gap-[6px] border border-[var(--ab-red)] bg-[#3a1f1f] px-[7px] py-[3px] text-[11px] text-[var(--ab-red)] arrangement-banner arrangement-banner--error"
          role="alert"
          data-testid="arrangement-engine-error"
        >
          {engine.error.length > 0
            ? engine.error
            : "Arrangement engine reported an error while preparing tracks."}
        </div>
      ) : null}

      {loading ? (
        <div
          className="flex items-center justify-between gap-[6px] border border-[var(--ab-line)] bg-[var(--ab-stage)] px-[7px] py-[3px] text-[11px] text-[var(--ab-muted)] arrangement-banner"
          role="status"
          data-testid="arrangement-loading"
        >
          Loading arrangement clips…
        </div>
      ) : null}

      {showWarming ? (
        <div
          className="flex items-center justify-between gap-[6px] border border-[var(--ab-yellow)] bg-[#3a3118] px-[7px] py-[3px] text-[11px] text-[var(--ab-yellow)] arrangement-banner arrangement-banner--warming"
          role="status"
          data-testid="arrangement-warming"
          data-ready-tracks={engine.readyCount}
          data-total-tracks={engine.totalCount}
        >
          Warming instruments — {String(engine.readyCount)}/
          {String(engine.totalCount)} tracks ready
          {engine.warmingCount > 0
            ? ` · ${String(engine.warmingCount)} warming`
            : ""}
          {engine.errorCount > 0
            ? ` · ${String(engine.errorCount)} with errors`
            : ""}
        </div>
      ) : null}

      {activating && error === null && !offline ? (
        <div
          className="flex items-center justify-between gap-[6px] border border-[var(--ab-line)] bg-[var(--ab-stage)] px-[7px] py-[3px] text-[11px] text-[var(--ab-muted)] arrangement-banner"
          role="status"
          data-testid="arrangement-activating"
        >
          Activating arrangement mode…
        </div>
      ) : null}

      {loaded && totalClips === 0 ? (
        <div
          className="flex items-center justify-between gap-[6px] border border-dashed border-[var(--ab-line-soft)] bg-[var(--ab-stage)] px-[7px] py-[3px] text-[11px] text-[var(--ab-muted)] arrangement-banner arrangement-banner--empty"
          data-testid="arrangement-empty"
        >
          No clips yet. Empty track lanes stay visible until clips are recorded
          or added.
        </div>
      ) : null}
    </div>
  );
}
