import { useEffect, useState, type ReactElement, type ReactNode } from "react";

import { createMeterStore } from "../utils/meter-store";
import { TrackMetersContext } from "../utils/track-meters-context";

export interface TrackMeterProviderProps {
  readonly url: string;
  readonly children: ReactNode;
}

export function TrackMeterProvider({
  url,
  children,
}: TrackMeterProviderProps): ReactElement {
  const [store] = useState(() =>
    createMeterStore({
      url,
      reconnectBaseMs: 250,
      reconnectMaxMs: 2000,
    }),
  );

  useEffect(() => {
    store.start();

    return () => {
      store.stop();
    };
  }, [store]);

  return (
    <TrackMetersContext.Provider value={store}>
      {children}
    </TrackMetersContext.Provider>
  );
}
