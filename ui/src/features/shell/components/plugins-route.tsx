import type { ReactElement } from "react";

import { PluginsPage } from "../../plugins";
import type { ShellData } from "../hooks/use-shell-data";
import * as actions from "../../../state/actions";

export function PluginsRoute({
  shell,
}: {
  readonly shell: ShellData;
}): ReactElement {
  const { app, pluginAssignments } = shell;

  return (
    <PluginsPage
      inventory={app.plugins}
      assignments={pluginAssignments}
      unavailable={app.pluginError !== null}
      busy={app.pluginBusy}
      onRescan={() => {
        void actions.rescanPlugins();
      }}
      onReload={() => {
        void actions.loadPlugins();
      }}
    />
  );
}
