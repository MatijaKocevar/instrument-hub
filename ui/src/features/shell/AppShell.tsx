import type { ReactElement } from "react";

import type { RouterState } from "../../state/router";
import { useArrangementEngine } from "../arrangement";
import {
  useConnectionToasts,
  useGridStatusToasts,
  useMidiStatusToasts,
  usePatchStatusToasts,
  usePluginStatusToasts,
  useProjectStatusToasts,
} from "../toasts";
import { BottomTabs } from "./BottomTabs";
import { RouteOutlet } from "./RouteOutlet";
import { ShellFooter } from "./ShellFooter";
import { Sidebar } from "./Sidebar";
import type { ShellNavProps } from "./navigation";
import { useShellData } from "./useShellData";
import { NARROW_BREAKPOINT, useViewportWidth } from "./useViewportWidth";

export interface AppShellProps {
  readonly router: RouterState;
  readonly viewportWidth?: number | undefined;
}

export function AppShell({
  router,
  viewportWidth,
}: AppShellProps): ReactElement {
  const shell = useShellData(router);
  const width = useViewportWidth(viewportWidth);
  const narrow = width < NARROW_BREAKPOINT;
  const { app, store, state, grid, instrumentPatch } = shell;

  useArrangementEngine(router.route, state, store);

  useConnectionToasts(app.phase, app.error);
  useGridStatusToasts(grid.pluginPage);
  useMidiStatusToasts(app.midi);
  usePatchStatusToasts(instrumentPatch);
  usePluginStatusToasts(app.plugins);
  useProjectStatusToasts(app.project);

  const navProps: ShellNavProps = {
    route: router.route,
    navigate: router.navigate,
    prefetch: shell.prefetchRoute,
    phase: app.phase,
    lanEnabled: app.pairing?.lanEnabled === true,
    paired: store.token !== null,
    version: shell.version,
  };

  return (
    <div
      className={`app-shell app-shell--${narrow ? "narrow" : "wide"}`}
      data-testid="app-shell"
      data-layout={narrow ? "narrow" : "wide"}
      data-viewport-width={width}
    >
      {narrow ? null : <Sidebar {...navProps} shell={shell} />}

      <div className="app-shell__main">
        <main className="app" data-route={router.route}>
          <div className="app__route">
            <RouteOutlet router={router} shell={shell} />
          </div>

          <ShellFooter shell={shell} />
        </main>
      </div>

      {narrow ? <BottomTabs {...navProps} /> : null}
    </div>
  );
}
