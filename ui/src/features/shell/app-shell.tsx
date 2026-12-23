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
        className={`app-shell flex h-dvh min-h-0 flex-col overflow-hidden bg-[var(--ab-deep)] text-[var(--ab-text)] max-[900px]:h-auto max-[900px]:min-h-dvh max-[900px]:overflow-visible max-[900px]:pb-[48px] ${variantClass("app-shell--", narrow ? "narrow" : "wide")} app-shell--${narrow ? "narrow" : "wide"}`}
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

        <header
          className="flex h-[30px] flex-none items-center gap-[4px] border-b border-[var(--ab-line)] bg-[var(--ab-deep)] pl-[4px] pr-[8px] app-controlbar"
          data-testid="app-controlbar"
        >
          <button
            type="button"
            className="grid h-[22px] w-[22px] flex-none place-items-center border border-transparent bg-transparent text-[12px] leading-none text-[var(--ab-muted)] hover:border-[var(--ab-line)] hover:bg-[var(--ab-hover)] hover:text-[var(--ab-text-bright)]"
            title={sidebarOpen ? "Hide browser" : "Show browser"}
            aria-label={sidebarOpen ? "Hide sidebar" : "Show sidebar"}
            data-testid="sidebar-toggle"
            data-help={
              sidebarOpen
                ? "Hide the browser sidebar to give the workspace more room."
                : "Show the browser sidebar with workspace navigation and effects."
            }
            onClick={toggleSidebar}
          >
            ☰
          </button>
          <ViewSwitchButton
            route={router.route}
            navigate={router.navigate}
            prefetch={shell.prefetchRoute}
          />
          <div
            className="flex min-w-[0] flex-1 items-center gap-[4px] overflow-x-auto [scrollbar-width:none] app__topbar-slot"
            data-testid="app-topbar-slot"
          />
          <LatencyIndicator audio={app.audio} midi={app.midi} />
        </header>

        <div
          className={`grid min-h-0 flex-auto ${sidebarOpen && !narrow ? "grid-cols-[240px_minmax(0,1fr)]" : "grid-cols-[minmax(0,1fr)]"} max-[900px]:flex max-[900px]:flex-col app-shell__body`}
        >
          {narrow || !sidebarOpen ? null : (
            <Sidebar shell={shell} route={router.route} />
          )}

          <div className="flex min-h-0 min-w-0 flex-col app-shell__main max-[900px]:min-h-[calc(100dvh-52px)]">
            <main
              className="app flex min-h-0 min-w-0 flex-auto flex-col overflow-hidden [&[data-route=audio]]:overflow-y-auto [&[data-route=audio]]:p-[10px] [&[data-route=plugins]]:overflow-y-auto [&[data-route=plugins]]:p-[10px] [&[data-route=settings]]:overflow-y-auto [&[data-route=settings]]:p-[10px] max-[900px]:flex-none max-[900px]:overflow-visible max-[900px]:p-[8px]"
              data-route={router.route}
            >
              <div className="flex min-h-0 min-w-0 flex-auto flex-col overflow-hidden [.app[data-route=audio]_&]:overflow-visible [.app[data-route=plugins]_&]:overflow-visible [.app[data-route=settings]_&]:overflow-visible app__route">
                <RouteOutlet router={router} shell={shell} />
              </div>
            </main>
          </div>
        </div>

        <ShellFooter shell={shell} />

        {narrow ? <BottomTabs {...navProps} /> : null}
      </div>
    </TrackMeterProvider>
  );
}
