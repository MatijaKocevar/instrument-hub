import type { ReactElement } from "react";

import { AB_BUTTON_DANGER, AB_LABEL, AB_PANEL_HEADER, cx } from "../../../ui";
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

const ROW_LIST =
  "m-0 grid [&>div]:flex [&>div]:justify-between [&>div]:gap-[8px] [&>div]:border-b [&>div]:border-[var(--ab-line)] [&>div]:py-[3px] [&>div:last-child]:border-b-0 [&_dt]:text-[10px] [&_dt]:text-[var(--ab-muted)] [&_dd]:m-0 [&_dd]:text-right [&_dd]:font-mono [&_dd]:text-[10px] [&_dd]:tabular-nums [&_dd]:text-[var(--ab-text)] [&_dd]:[overflow-wrap:anywhere] [&_code]:font-mono [&_code]:text-[10px] [&_code]:text-[var(--ab-text)]";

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
      className="flex min-w-0 flex-col border border-[var(--ab-line)] bg-[var(--ab-row)] settings__card"
      aria-labelledby="settings-account-title"
      data-testid="settings-account"
    >
      <header className={cx(AB_PANEL_HEADER, "settings__head")}>
        <div className="flex min-w-0 items-center gap-[6px]">
          <h3
            className="m-0 truncate text-[10px] font-bold uppercase tracking-[0.06em] text-[var(--ab-text)] settings__title"
            id="settings-account-title"
          >
            This browser
          </h3>
          <span className={cx(AB_LABEL, "settings__eyebrow")}>Account</span>
        </div>
      </header>

      <div className="flex flex-col gap-[6px] p-[8px]">
        <dl className={cx(ROW_LIST, "settings__meta")}>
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
                <Skeleton width="2rem" height="0.7rem" />
              ) : (
                pairedClients
              )}
            </dd>
          </div>
        </dl>

        <button
          className={cx(
            AB_BUTTON_DANGER,
            "h-[22px] self-start px-[8px] text-[11px] settings__button",
          )}
          type="button"
          data-testid="settings-revoke-token"
          data-help="Sign out every paired tablet. This desktop re-pairs itself automatically while LAN mode stays on."
          disabled={!canRevoke}
          onClick={() => {
            onForget?.();
          }}
        >
          Revoke pairing tokens
        </button>
        <p className="m-0 text-[10px] leading-[1.4] text-[var(--ab-muted)] settings__hint">
          Revoking signs out every paired tablet. This desktop re-pairs itself
          automatically while LAN mode stays on.
        </p>
      </div>
    </section>
  );
}
