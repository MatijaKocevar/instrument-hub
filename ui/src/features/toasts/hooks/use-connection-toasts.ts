import { useEffect, useRef } from "react";

import * as actions from "../../../state/actions";
import type { ConnectionPhase } from "../../../state/types/snapshot";

export function useConnectionToasts(
  phase: ConnectionPhase,
  error: string | null,
): void {
  const wasOffline = useRef(false);

  useEffect(() => {
    if (phase === "offline") {
      wasOffline.current = true;
      actions.notify({
        severity: "error",
        title: "Engine unreachable",
        detail: error ?? "The control API is not responding.",
        key: "connection",
        sticky: true,
      });
      return;
    }

    if (phase === "ready" && wasOffline.current) {
      wasOffline.current = false;
      actions.notify({
        severity: "success",
        title: "Reconnected",
        detail: "The engine is reachable again.",
        key: "connection",
      });
    }
  }, [error, phase]);
}
