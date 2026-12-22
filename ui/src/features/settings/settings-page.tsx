import type { ReactElement } from "react";

import type { ControlPairingState } from "../../api/client";
import type { ConnectionPhase } from "../../state/store";
import { AccountCard } from "./components/account-card";
import { AboutCard } from "./components/about-card";
import { PairingPanel } from "../pairing";
import { SettingsHeader } from "./components/settings-header";

export interface SettingsPageProps {
  readonly pairing: ControlPairingState | null;
  readonly token: string | null;
  readonly pairingBusy?: boolean;
  readonly connection: ConnectionPhase;
  readonly baseUrl: string;
  readonly application?: {
    readonly name: string;
    readonly version: string;
  } | null;
  readonly schemaVersion?: number | null;
  readonly uptimeMs?: number | null;
  readonly loading?: boolean;
  readonly onToggleLan?: (enabled: boolean) => void;
  readonly onForget?: () => void;
  readonly onPair?: (code: string) => void;
}

export function SettingsPage({
  pairing,
  token,
  pairingBusy = false,
  connection,
  baseUrl,
  application = null,
  schemaVersion = null,
  uptimeMs = null,
  loading = false,
  onToggleLan,
  onForget,
  onPair,
}: SettingsPageProps): ReactElement {
  const lanEnabled = pairing?.lanEnabled === true;
  const pairedClients = pairing?.pairedClients ?? 0;
  const canRevoke = lanEnabled && !pairingBusy && onForget !== undefined;

  return (
    <section
      className="flex flex-col gap-[var(--ih-space-4)] p-[0] [border:0] rounded-[0] [background:transparent] page gap-[var(--ih-space-4)] settings"
      data-testid="settings-page"
    >
      <SettingsHeader />

      <PairingPanel
        pairing={pairing}
        token={token}
        busy={pairingBusy}
        loading={pairing === null}
        {...(onToggleLan === undefined ? {} : { onToggleLan })}
        {...(onForget === undefined ? {} : { onForget })}
        {...(onPair === undefined ? {} : { onPair })}
      />

      <div className="grid gap-[var(--ih-space-2)] grid-cols-[repeat(auto-fit,_minmax(18rem,_1fr))] settings__grid">
        <AccountCard
          connection={connection}
          baseUrl={baseUrl}
          token={token}
          pairedClients={pairedClients}
          canRevoke={canRevoke}
          loading={loading}
          onForget={onForget}
        />

        <AboutCard
          application={application}
          schemaVersion={schemaVersion}
          uptimeMs={uptimeMs}
          loading={loading}
        />
      </div>
    </section>
  );
}
