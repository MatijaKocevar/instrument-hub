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
          className="flex items-center justify-between gap-[var(--ih-space-2)] p-[6px_10px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-panel)] text-[var(--ih-muted)] text-[12px] arrangement-banner [border-color:rgb(217_97_97_/_50%)] [background:var(--ih-danger-soft)] text-[var(--ih-danger-text)] arrangement-banner--error"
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
          className="flex items-center justify-between gap-[var(--ih-space-2)] p-[6px_10px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-panel)] text-[var(--ih-muted)] text-[12px] arrangement-banner"
          role="status"
          data-testid="arrangement-connecting"
        >
          Connecting to the engine…
        </div>
      ) : null}

      {polling ? (
        <div
          className="flex items-center justify-between gap-[var(--ih-space-2)] p-[6px_10px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-panel)] text-[var(--ih-muted)] text-[12px] arrangement-banner [border-color:rgb(214_166_60_/_45%)] [background:var(--ih-warning-soft)] text-[var(--ih-warning-text)] arrangement-banner--warming"
          role="status"
          data-testid="arrangement-live-offline"
        >
          Live updates disconnected — checking for changes every 2 seconds.
        </div>
      ) : null}

      {error !== null ? (
        <div
          className="flex items-center justify-between gap-[var(--ih-space-2)] p-[6px_10px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-panel)] text-[var(--ih-muted)] text-[12px] arrangement-banner [border-color:rgb(217_97_97_/_50%)] [background:var(--ih-danger-soft)] text-[var(--ih-danger-text)] arrangement-banner--error"
          role="alert"
          data-testid="arrangement-error"
        >
          <span>{error}</span>
          <button
            type="button"
            className="flex-none min-h-[26px] p-[2px_9px] [border:1px_solid_var(--ih-border-strong)] rounded-[4px] [background:var(--ih-panel-raised)] text-[var(--ih-text)] [font:inherit] text-[11px] cursor-pointer [&:hover]:[border-color:var(--ih-accent)] [&:hover]:text-[var(--ih-text-bright)] arrangement-banner__button"
            data-testid="arrangement-retry"
            onClick={onRetry}
          >
            Retry
          </button>
        </div>
      ) : null}

      {engineFailed ? (
        <div
          className="flex items-center justify-between gap-[var(--ih-space-2)] p-[6px_10px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-panel)] text-[var(--ih-muted)] text-[12px] arrangement-banner [border-color:rgb(217_97_97_/_50%)] [background:var(--ih-danger-soft)] text-[var(--ih-danger-text)] arrangement-banner--error"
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
          className="flex items-center justify-between gap-[var(--ih-space-2)] p-[6px_10px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-panel)] text-[var(--ih-muted)] text-[12px] arrangement-banner"
          role="status"
          data-testid="arrangement-loading"
        >
          Loading arrangement clips…
        </div>
      ) : null}

      {showWarming ? (
        <div
          className="flex items-center justify-between gap-[var(--ih-space-2)] p-[6px_10px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-panel)] text-[var(--ih-muted)] text-[12px] arrangement-banner [border-color:rgb(214_166_60_/_45%)] [background:var(--ih-warning-soft)] text-[var(--ih-warning-text)] arrangement-banner--warming"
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
          className="flex items-center justify-between gap-[var(--ih-space-2)] p-[6px_10px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-panel)] text-[var(--ih-muted)] text-[12px] arrangement-banner"
          role="status"
          data-testid="arrangement-activating"
        >
          Activating arrangement mode…
        </div>
      ) : null}

      {loaded && totalClips === 0 ? (
        <div
          className="flex items-center justify-between gap-[var(--ih-space-2)] p-[6px_10px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-panel)] text-[var(--ih-muted)] text-[12px] arrangement-banner border-dashed [background:rgb(42_42_42_/_55%)] arrangement-banner--empty"
          data-testid="arrangement-empty"
        >
          No clips yet. Empty track lanes stay visible until clips are recorded
          or added.
        </div>
      ) : null}
    </div>
  );
}
