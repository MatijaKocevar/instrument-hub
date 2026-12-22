import type { ReactElement } from "react";

import { Skeleton } from "../../loading";
import type { ConnectionPhase } from "../../../state/store";

const PHASE_LABEL: Record<ConnectionPhase, string> = {
  idle: "Idle",
  connecting: "Connecting",
  ready: "Connected",
  offline: "Offline",
};

interface AccountCardProps {
  readonly connection: ConnectionPhase;
  readonly baseUrl: string;
  readonly token: string | null;
  readonly pairedClients: number;
  readonly canRevoke: boolean;
  readonly loading?: boolean;
  readonly onForget?: (() => void) | undefined;
}

export function AccountCard({
  connection,
  baseUrl,
  token,
  pairedClients,
  canRevoke,
  loading = false,
  onForget,
}: AccountCardProps): ReactElement {
  return (
    <section
      className="flex flex-col gap-[var(--ih-space-2)] p-[var(--ih-space-3)] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] [background:var(--ih-panel-gradient)] shadow-[var(--ih-shadow)] settings__card"
      aria-labelledby="settings-account-title"
      data-testid="settings-account"
    >
      <header className="settings__head">
        <p className="m-[0_0_2px] text-[var(--ih-muted)] text-[12px] font-bold tracking-[0.12em] uppercase settings__eyebrow">
          Account
        </p>
        <h3
          className="m-[0] text-[var(--ih-text-bright)] text-[14px] font-semibold settings__title"
          id="settings-account-title"
        >
          This browser
        </h3>
      </header>

      <dl className="grid gap-[0] m-[0] [&_div]:flex [&_div]:justify-between [&_div]:gap-[var(--ih-space-2)] [&_div]:p-[4px_0] [&_div]:[border-bottom:1px_solid_var(--ih-border)] [&_dt]:text-[var(--ih-muted)] [&_dt]:text-[13px] [&_dd]:m-[0] [&_dd]:text-[var(--ih-text)] [&_dd]:[font-family:var(--ih-mono)] [&_dd]:text-[13px] [&_dd]:text-right [&_dd]:[overflow-wrap:anywhere] [&_code]:text-[var(--ih-text)] [&_code]:[font-family:var(--ih-mono)] [&_code]:text-[13px] settings__meta">
        <div>
          <dt>Connection</dt>
          <dd data-testid="settings-connection" data-phase={connection}>
            {PHASE_LABEL[connection]}
          </dd>
        </div>
        <div>
          <dt>Control API</dt>
          <dd>
            <code data-testid="settings-endpoint">{baseUrl}</code>
          </dd>
        </div>
        <div>
          <dt>Pairing token</dt>
          <dd
            data-testid="settings-token-state"
            data-paired={token === null ? "false" : "true"}
          >
            {token === null ? "Not paired" : "Stored in this browser"}
          </dd>
        </div>
        <div>
          <dt>Paired tablets</dt>
          <dd data-testid="settings-paired-clients">
            {loading ? (
              <Skeleton width="2rem" height="0.85rem" />
            ) : (
              pairedClients
            )}
          </dd>
        </div>
      </dl>

      <button
        className="self-start min-h-[44px] p-[4px_12px] [border:1px_solid_var(--ih-border-strong)] rounded-[var(--ih-radius)] [background:var(--ih-panel-raised)] text-[var(--ih-text)] [font:inherit] text-[13px] font-medium cursor-pointer [&:hover:not(:disabled)]:[border-color:var(--ih-accent)] [&:hover:not(:disabled)]:[background:var(--ih-panel-hover)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:outline-offset-[1px] [&:disabled]:opacity-[0.45] [&:disabled]:cursor-default settings__button"
        type="button"
        data-testid="settings-revoke-token"
        disabled={!canRevoke}
        onClick={() => {
          onForget?.();
        }}
      >
        Revoke pairing tokens
      </button>
      <p className="m-[0] text-[var(--ih-muted)] text-[13px] leading-[1.45] settings__hint">
        Revoking signs out every paired tablet. This desktop re-pairs itself
        automatically while LAN mode stays on.
      </p>
    </section>
  );
}
