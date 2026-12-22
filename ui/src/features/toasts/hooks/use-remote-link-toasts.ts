import { useEffect, useRef } from "react";

import * as actions from "../../../state/actions";
import type { RemoteConnection, RemoteLinkSnapshot } from "../../remote";

const KEY = "remote-link";

export function useRemoteLinkToasts(
  connection: RemoteConnection,
  link: RemoteLinkSnapshot | null,
): void {
  const wasLost = useRef(false);
  const lost =
    connection !== "offline" &&
    link !== null &&
    link.everConnected &&
    !link.connected;

  useEffect(() => {
    if (connection === "offline") {
      if (wasLost.current) actions.dismissToastKey(KEY);

      wasLost.current = false;
      return;
    }

    if (lost) {
      wasLost.current = true;
      actions.notify({
        severity: "warning",
        title: "Live link lost",
        detail: "Reconnecting automatically — the set list stays usable.",
        key: KEY,
        sticky: true,
      });
      return;
    }

    if (!wasLost.current) return;

    wasLost.current = false;
    actions.resolveToast(KEY, {
      severity: "success",
      title: "Live link restored",
      key: KEY,
    });
  }, [connection, lost]);
}
