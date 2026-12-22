import { useEffect, useState, useSyncExternalStore } from "react";

import { createMeterStore } from "../../grid";
import { createMeterLink, type RemoteLinkSnapshot } from "../utils/meter-link";

export function useRemoteLink(url: string): RemoteLinkSnapshot {
  const [link] = useState(() =>
    createMeterLink(
      createMeterStore({
        url,
        reconnectBaseMs: 250,
        reconnectMaxMs: 2000,
      }),
    ),
  );

  useEffect(() => {
    link.start();

    return () => {
      link.stop();
    };
  }, [link]);

  return useSyncExternalStore(
    link.subscribe,
    link.getSnapshot,
    link.getSnapshot,
  );
}
