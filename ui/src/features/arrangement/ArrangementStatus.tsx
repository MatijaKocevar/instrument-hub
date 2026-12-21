import type { ReactElement } from "react";

import type { ArrangementEngineSummary } from "./arrangementTypes";

interface ArrangementStatusProps {
  readonly engine: ArrangementEngineSummary;
  readonly loading: boolean;
  readonly error: string | null;
  readonly loaded: boolean;
  readonly totalClips: number;
  readonly onRetry: () => void;
}

export function ArrangementStatus({
  engine,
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

  const showWarming = warming || warmingState;

  if (
    error === null &&
    !loading &&
    !engineFailed &&
    !showWarming &&
    !activating &&
    !(loaded && totalClips === 0)
  )
    return null;

  return (
    <div className="arrangement-status" data-testid="arrangement-status">
      {error !== null ? (
        <div
          className="arrangement-banner arrangement-banner--error"
          role="alert"
          data-testid="arrangement-error"
        >
          <span>{error}</span>
          <button
            type="button"
            className="arrangement-banner__button"
            data-testid="arrangement-retry"
            onClick={onRetry}
          >
            Retry
          </button>
        </div>
      ) : null}

      {engineFailed ? (
        <div
          className="arrangement-banner arrangement-banner--error"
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
          className="arrangement-banner"
          role="status"
          data-testid="arrangement-loading"
        >
          Loading arrangement clips…
        </div>
      ) : null}

      {showWarming ? (
        <div
          className="arrangement-banner arrangement-banner--warming"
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

      {activating && error === null ? (
        <div
          className="arrangement-banner"
          role="status"
          data-testid="arrangement-activating"
        >
          Activating arrangement mode…
        </div>
      ) : null}

      {loaded && totalClips === 0 ? (
        <div
          className="arrangement-banner arrangement-banner--empty"
          data-testid="arrangement-empty"
        >
          No clips yet. Empty track lanes stay visible until clips are recorded
          or added.
        </div>
      ) : null}
    </div>
  );
}
