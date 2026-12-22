import { variantClass } from "../../class-variants";
import type { ReactElement } from "react";

import type { RouterState } from "../../state/utils/router";
import { useArrangementEngine } from "../arrangement";
import {
  useConnectionToasts,
  useGridStatusToasts,
  useMidiStatusToasts,
  usePatchStatusToasts,
  usePluginStatusToasts,
  useProjectStatusToasts,
} from "../toasts";
import { BottomTabs } from "./components/bottom-tabs";
import { RouteOutlet } from "./components/route-outlet";
import { ShellFooter } from "./components/shell-footer";
import { Sidebar } from "./components/sidebar";
import type { ShellNavProps } from "./utils/navigation";
import { useShellData } from "./hooks/use-shell-data";
import {
  NARROW_BREAKPOINT,
  useViewportWidth,
} from "./hooks/use-viewport-width";
import * as actions from "../../state/actions";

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
  const { app, state, grid, instrumentPatch } = shell;

  useArrangementEngine(router.route, state);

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
    paired: actions.token() !== null,
    version: shell.version,
  };

  return (
    <div
      className={`grid grid-cols-[208px_minmax(0,_1fr)] min-h-[100%] max-[900px]:flex max-[900px]:flex-col app-shell ${variantClass("app-shell--", narrow ? "narrow" : "wide")} app-shell--${narrow ? "narrow" : "wide"}`}
      data-testid="app-shell"
      data-layout={narrow ? "narrow" : "wide"}
      data-viewport-width={width}
    >
      {narrow ? null : <Sidebar {...navProps} shell={shell} />}

      <div className="min-w-[0] min-h-[100vh] app-shell__main">
        <main
          className="[&[data-route=arrangement]]:h-[100dvh] [&[data-route=arrangement]]:min-h-[0] [&[data-route=arrangement]]:overflow-hidden [&[data-route=grid]]:h-[100dvh] [&[data-route=grid]]:min-h-[0] [&[data-route=grid]]:overflow-hidden [&[data-route=instrument]]:h-[100dvh] [&[data-route=instrument]]:min-h-[0] [&[data-route=instrument]]:overflow-hidden max-[900px]:[&[data-route=instrument]]:h-[auto] max-[900px]:[&[data-route=instrument]]:min-h-[100dvh] max-[900px]:[&[data-route=instrument]]:overflow-visible max-[900px]:[&[data-route=grid]]:h-[auto] max-[900px]:[&[data-route=grid]]:min-h-[100dvh] max-[900px]:[&[data-route=grid]]:overflow-visible flex flex-col gap-[var(--ih-space-3)] min-h-[100%] p-[var(--shell-inner-padding)] max-[900px]:gap-[var(--ih-space-3)] max-[900px]:p-[var(--ih-space-3)_var(--ih-space-3)_5rem] app"
          data-route={router.route}
        >
          <div className="[.app[data-route=arrangement]_&]:flex-auto [.app[data-route=arrangement]_&]:min-h-[0] [.app[data-route=grid]_&]:min-h-[0] [.app[data-route=grid]_&]:flex-auto [.app[data-route=instrument]_&]:flex-auto [.app[data-route=instrument]_&]:min-h-[0] max-[900px]:[.app[data-route=grid]_&]:flex-none flex flex-col gap-[var(--ih-space-3)] app__route">
            <RouteOutlet router={router} shell={shell} />
          </div>

          <ShellFooter shell={shell} />
        </main>
      </div>

      {narrow ? <BottomTabs {...navProps} /> : null}
    </div>
  );
}
