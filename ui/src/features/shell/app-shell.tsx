import { variantClass } from "../../class-variants";
import { useEffect, useState, type ReactElement } from "react";

import type { RouterState } from "../../state/utils/router";
import { useArrangementEngine } from "../arrangement";
import { metersUrlFor, TrackMeterProvider } from "../grid";
import {
  useConnectionToasts,
  useGridStatusToasts,
  useMidiStatusToasts,
  usePatchStatusToasts,
  usePluginStatusToasts,
  useProjectStatusToasts,
} from "../toasts";
import { AppMenuBar } from "./components/app-menu-bar";
import { BottomTabs } from "./components/bottom-tabs";
import { RouteOutlet } from "./components/route-outlet";
import { ShellFooter } from "./components/shell-footer";
import { LatencyIndicator } from "./components/latency-indicator";
import { ViewSwitchButton } from "./components/view-switch-button";
import { Sidebar } from "./components/sidebar";
import type { ShellNavProps } from "./utils/navigation";
import { usePlaybackShortcut } from "./hooks/use-playback-shortcut";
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
  const [sidebarOpen, setSidebarOpen] = useState(() => {
    if (typeof localStorage === "undefined") return true;

    try {
      return localStorage.getItem("instrument-hub.sidebar.open") !== "false";
    } catch {
      return true;
    }
  });
  const toggleSidebar = (): void => {
    setSidebarOpen((open) => {
      const next = !open;

      try {
        localStorage.setItem("instrument-hub.sidebar.open", String(next));
      } catch {}

      return next;
    });
  };
  const width = useViewportWidth(viewportWidth);
  const narrow = width < NARROW_BREAKPOINT;
  const { app, state, grid, instrumentPatch } = shell;

  const { route: currentRoute, navigate } = router;

  useArrangementEngine(currentRoute, state);
  usePlaybackShortcut({ state, phase: app.phase });

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (
        event.key !== "Tab" ||
        event.repeat ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey
      )
        return;

      const target = event.target as HTMLElement | null;

      if (
        target !== null &&
        target.closest(
          "input, textarea, select, [contenteditable='true'], [role='dialog'], [role='menu']",
        ) !== null
      )
        return;

      event.preventDefault();
      navigate(currentRoute === "grid" ? "/arrangement" : "/grid");
    };

    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [currentRoute, navigate]);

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
    <TrackMeterProvider url={metersUrlFor(actions.baseUrl(), actions.token())}>
      <div
        className={`flex flex-col min-h-[100%] [--app-menubar-height:28px] app-shell ${variantClass("app-shell--", narrow ? "narrow" : "wide")} app-shell--${narrow ? "narrow" : "wide"}`}
        data-testid="app-shell"
        data-layout={narrow ? "narrow" : "wide"}
        data-viewport-width={width}
      >
        <AppMenuBar
        shell={shell}
        route={router.route}
        navigate={router.navigate}
        prefetch={shell.prefetchRoute}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={toggleSidebar}
      />

      <div className={`grid flex-auto min-h-[0] ${sidebarOpen && !narrow ? "grid-cols-[232px_minmax(0,_1fr)]" : "grid-cols-[minmax(0,_1fr)]"} max-[900px]:flex max-[900px]:flex-col app-shell__body`}>
        {narrow || !sidebarOpen ? null : <Sidebar shell={shell} />}

        <div className="min-w-[0] min-h-[calc(100vh-var(--app-menubar-height))] app-shell__main">
          <main
            className="[&[data-route=arrangement]]:h-[calc(100dvh-var(--app-menubar-height))] [&[data-route=arrangement]]:min-h-[0] [&[data-route=arrangement]]:overflow-hidden [&[data-route=grid]]:h-[calc(100dvh-var(--app-menubar-height))] [&[data-route=grid]]:min-h-[0] [&[data-route=grid]]:overflow-hidden [&[data-route=instrument]]:h-[calc(100dvh-var(--app-menubar-height))] [&[data-route=instrument]]:min-h-[0] [&[data-route=instrument]]:overflow-hidden max-[900px]:[&[data-route=instrument]]:h-[auto] max-[900px]:[&[data-route=instrument]]:min-h-[calc(100dvh-var(--app-menubar-height))] max-[900px]:[&[data-route=instrument]]:overflow-visible max-[900px]:[&[data-route=grid]]:h-[auto] max-[900px]:[&[data-route=grid]]:min-h-[calc(100dvh-var(--app-menubar-height))] max-[900px]:[&[data-route=grid]]:overflow-visible flex flex-col gap-[var(--ih-space-2)] min-h-[100%] p-[var(--shell-inner-padding)] max-[900px]:gap-[var(--ih-space-2)] max-[900px]:p-[var(--ih-space-3)_var(--ih-space-3)_5rem] app"
            data-route={router.route}
          >
            <div className="flex flex-none items-center justify-between gap-[var(--ih-space-2)] min-h-[24px] app__topbar">
              <div className="flex items-center gap-[6px]">
              <button
                type="button"
                className="flex h-[24px] w-[26px] items-center justify-center rounded-[4px] text-[14px] leading-[1] text-[var(--ih-muted)] cursor-pointer [border:1px_solid_var(--ih-border)] [background:var(--ih-panel-raised)] [&:hover]:[border-color:var(--ih-accent)] [&:hover]:text-[var(--ih-text-bright)]"
                title={sidebarOpen ? "Hide sidebar" : "Show sidebar"}
                aria-label={sidebarOpen ? "Hide sidebar" : "Show sidebar"}
                data-testid="sidebar-toggle"
                onClick={toggleSidebar}
              >
                ☰
              </button>
              <ViewSwitchButton
                route={router.route}
                navigate={router.navigate}
                prefetch={shell.prefetchRoute}
              />
              </div>
              <div
                className="flex min-w-[0] flex-1 items-center overflow-x-auto [scrollbar-width:none] app__topbar-slot"
                data-testid="app-topbar-slot"
              />
              <LatencyIndicator audio={app.audio} midi={app.midi} />
            </div>

            <div className="[.app[data-route=arrangement]_&]:flex-auto [.app[data-route=arrangement]_&]:min-h-[0] [.app[data-route=grid]_&]:min-h-[0] [.app[data-route=grid]_&]:flex-auto [.app[data-route=instrument]_&]:flex-auto [.app[data-route=instrument]_&]:min-h-[0] max-[900px]:[.app[data-route=grid]_&]:flex-none flex flex-col gap-[var(--ih-space-2)] min-h-[0] app__route">
              <RouteOutlet router={router} shell={shell} />
            </div>

            <ShellFooter shell={shell} />
          </main>
        </div>

        {narrow ? <BottomTabs {...navProps} /> : null}
      </div>
      </div>
    </TrackMeterProvider>
  );
}
