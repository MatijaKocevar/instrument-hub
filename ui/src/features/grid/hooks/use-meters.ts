import { useEffect, useState, useSyncExternalStore } from "react";

import { MeterStore, type MeterStoreOptions } from "../utils/meter-store";
import type { MeterSnapshot } from "../utils/meter-frame";

export function useMeters(options: MeterStoreOptions): MeterSnapshot {
  const [store] = useState(() => new MeterStore(options));

  useEffect(() => {
    store.start();

    return () => {
      store.stop();
    };
  }, [store]);

  return useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getSnapshot,
  );
}
