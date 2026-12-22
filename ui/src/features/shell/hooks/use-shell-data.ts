import { useCallback, useEffect, useMemo, useRef } from "react";

import { gridFromState } from "../../grid";
import {
  patchForInstrumentSlot,
  patchForTrack,
  trackForSlot,
} from "../../instrument";
import { pluginAssignmentsFromState } from "../../plugins";
import { useAppSelector, useAppStore } from "../../../state/app-store";
import {
  masterFromSearch,
  type RouterState,
  type ShellRoute,
} from "../../../state/router";

export function useShellData(router: RouterState) {
  const app = useAppSelector((snapshot) => snapshot);
  const store = useAppStore();
  const state = app.state;
  const grid = useMemo(() => gridFromState(state), [state]);
  const pluginAssignments = useMemo(
    () => pluginAssignmentsFromState(state),
    [state],
  );
  const armedSlot = state?.armedSlot ?? -1;
  const master = masterFromSearch(router.search);
  const instrumentSlot = master ? null : armedSlot >= 0 ? armedSlot : null;
  const track =
    state?.layout === "tracks"
      ? trackForSlot(state.tracks, instrumentSlot)
      : null;
  const instrumentPatch =
    state !== null && track !== null
      ? patchForTrack(state, track)
      : patchForInstrumentSlot(
          state?.families.flatMap((family) => family.patches) ?? [],
          instrumentSlot,
        );
  const prefetched = useRef(false);
  const hasState = state !== null;

  const prefetchRoute = useCallback(
    (route: ShellRoute): void => {
      if (route === "plugins" && app.plugins === null && !app.pluginBusy)
        void store.loadPlugins();

      if (route === "audio" && app.midi === null && !app.midiBusy)
        void store.loadMidi();

      if (route === "arrangement") {
        if (app.midi === null && !app.midiBusy) void store.loadMidi();
        if (app.arrangement === null && !app.arrangementLoading)
          void store.loadArrangement();
      }
    },
    [
      app.arrangement,
      app.arrangementLoading,
      app.midi,
      app.midiBusy,
      app.pluginBusy,
      app.plugins,
      store,
    ],
  );

  useEffect(() => {
    if (!hasState || prefetched.current) return;

    prefetched.current = true;

    if (app.plugins === null && !app.pluginBusy) void store.loadPlugins();
    if (app.midi === null && !app.midiBusy) void store.loadMidi();
  }, [app.midi, app.midiBusy, app.pluginBusy, app.plugins, hasState, store]);

  useEffect(() => {
    if (!hasState) return;

    if (master) {
      void store.loadMasterFxChain({ force: true });
    } else if (instrumentSlot !== null) {
      void store.loadFxChain(instrumentSlot);
    }

    const snapshot = store.getSnapshot();

    if (snapshot.plugins === null && !snapshot.pluginBusy)
      void store.loadPlugins();
  }, [hasState, instrumentSlot, master, store]);

  useEffect(() => {
    if (router.route !== "audio" && router.route !== "arrangement") return;

    const snapshot = store.getSnapshot();

    if (snapshot.midi === null && !snapshot.midiBusy) void store.loadMidi();
  }, [router.route, store]);

  return {
    app,
    store,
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
  };
}

export type ShellData = ReturnType<typeof useShellData>;
