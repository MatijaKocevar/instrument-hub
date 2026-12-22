import type { ReactElement } from "react";

import { SettingsPage } from "../../settings";
import type { ShellData } from "../hooks/use-shell-data";
import * as actions from "../../../state/actions";

export function SettingsRoute({
  shell,
}: {
  readonly shell: ShellData;
}): ReactElement {
  const { app, state } = shell;

  return (
    <SettingsPage
      pairing={app.pairing}
      token={actions.token()}
      pairingBusy={app.pairingBusy}
      connection={app.phase}
      baseUrl={actions.baseUrl()}
      application={state?.application ?? null}
      schemaVersion={state?.schemaVersion ?? null}
      uptimeMs={state?.uptimeMs ?? null}
      loading={state === null}
      onToggleLan={(enabled) => {
        void actions.toggleLan(enabled);
      }}
      onForget={() => {
        void actions.forgetPairing();
      }}
      onPair={(code) => {
        void actions.pair(code);
      }}
    />
  );
}
