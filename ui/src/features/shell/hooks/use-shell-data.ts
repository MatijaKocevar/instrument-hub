import { useCallback, useEffect, useMemo, useRef } from "react";
import { useShallow } from "zustand/react/shallow";

import { gridFromState } from "../../grid";
import {
  patchForInstrumentSlot,
  patchForTrack,
  trackForSlot,
} from "../../instrument";
import { pluginAssignmentsFromState } from "../../plugins";
import { useAppSelector } from "../../../state/app-store";
import * as actions from "../../../state/actions";
import {
  masterFromSearch,
  type RouterState,
  type ShellRoute,
} from "../../../state/utils/router";

export function useShellData(router: RouterState) {
  const app = useAppSelector(
    useShallow((snapshot) => {
      const { toasts: _toasts, ...appState } = snapshot;
      return appState;
    }),
  );
  const state = app.state;
  const grid = useMemo(() => gridFromState(state), [state]);
  const pluginAssignments = useMemo(
    () => pluginAssignmentsFromState(state),
    [state],
  );
  const armedSlot = state?.armedSlot ?? -1;
  const master = masterFromSearch(router.search);
  const instrumentSlot = master ? null : armedSlot >= 0 ? armedSlot : null;
  const track = useMemo(
    () =>
      state?.layout === "tracks"
        ? trackForSlot(state.tracks, instrumentSlot)
        : null,
    [state?.layout, state?.tracks, instrumentSlot],
  );
  const instrumentPatch = useMemo(
    () =>
      state !== null && track !== null
        ? patchForTrack(state, track)
        : patchForInstrumentSlot(
            state?.families.flatMap((family) => family.patches) ?? [],
            instrumentSlot,
          ),
    [instrumentSlot, state, track],
  );
  const prefetched = useRef(false);
  const hasState = state !== null;

  const prefetchRoute = useCallback(
    (route: ShellRoute): void => {
      if (route === "plugins" && app.plugins === null && !app.pluginBusy)
        void actions.loadPlugins();

      if (route === "audio" && app.midi === null && !app.midiBusy)
        void actions.loadMidi();

      if (route === "arrangement") {
        if (app.midi === null && !app.midiBusy) void actions.loadMidi();
        if (app.arrangement === null && !app.arrangementLoading)
          void actions.loadArrangement();
      }
    },
    [
      app.arrangement,
      app.arrangementLoading,
      app.midi,
      app.midiBusy,
      app.pluginBusy,
      app.plugins,
    ],
  );

  useEffect(() => {
    if (!hasState || prefetched.current) return;

    prefetched.current = true;

    if (app.plugins === null && !app.pluginBusy) void actions.loadPlugins();
    if (app.midi === null && !app.midiBusy) void actions.loadMidi();
  }, [app.midi, app.midiBusy, app.pluginBusy, app.plugins, hasState]);

  useEffect(() => {
    if (!hasState) return;

    if (master) {
      void actions.loadMasterFxChain({ force: true });
    } else if (instrumentSlot !== null) {
      void actions.loadFxChain(instrumentSlot);
    }

    const snapshot = actions.getSnapshot();

    if (snapshot.plugins === null && !snapshot.pluginBusy)
      void actions.loadPlugins();
  }, [hasState, instrumentSlot, master]);

  useEffect(() => {
    if (!hasState || state === null) return;

    for (const track of state.tracks ?? [])
      void actions.prefetchFxChain(track.slot);
  }, [hasState, state]);

  useEffect(() => {
    if (router.route !== "audio" && router.route !== "arrangement") return;

    const snapshot = actions.getSnapshot();

    if (snapshot.midi === null && !snapshot.midiBusy) void actions.loadMidi();
  }, [router.route]);

  return useMemo(
    () => ({
      app,
      state,
      live: app.live,
      grid,
      pluginAssignments,
      armedSlot,
      master,
      instrumentSlot,
      instrumentPatch,
      track,
      prefetchRoute,
      version: state?.application.version ?? "0.1.0",
    }),
    [
      app,
      armedSlot,
      grid,
      instrumentPatch,
      instrumentSlot,
      master,
      pluginAssignments,
      prefetchRoute,
      state,
      track,
    ],
  );
}

export type ShellData = ReturnType<typeof useShellData>;
