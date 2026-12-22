import { useEffect, useRef } from "react";

import type { ControlState } from "../../../api/client";
import type { ShellRoute } from "../../../state/router";
import type { AppStore } from "../../../state/store";

export function useArrangementEngine(
  route: ShellRoute,
  state: ControlState | null,
  store: AppStore,
): void {
  const pendingLeave = useRef(false);
  const safe =
    state !== null &&
    !state.transport.playing &&
    !state.transport.recording &&
    state.recording?.active !== true;
  const projectPath = state?.project?.path ?? "";
  const arrangementActive = state?.arrangement?.active === true;

  useEffect(() => {
    if (route !== "arrangement") return;

    pendingLeave.current = true;

    if (projectPath.length === 0 || arrangementActive) return;

    void store.enterArrangement();
  }, [arrangementActive, projectPath, route, store]);

  useEffect(() => {
    if (route === "arrangement" || !pendingLeave.current || !safe) return;

    pendingLeave.current = false;
    void store.leaveArrangementIfSafe();
  }, [route, safe, store]);
}
