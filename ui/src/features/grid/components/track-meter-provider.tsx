import type { ReactElement, ReactNode } from "react";

import { useMeters } from "../hooks/use-meters";
import { TrackMetersContext } from "../utils/track-meters-context";

export interface TrackMeterProviderProps {
  readonly url: string;
  readonly children: ReactNode;
}

export function TrackMeterProvider({
  url,
  children,
}: TrackMeterProviderProps): ReactElement {
  const meters = useMeters({
    url,
    reconnectBaseMs: 250,
    reconnectMaxMs: 2000,
  });

  return (
    <TrackMetersContext.Provider value={meters}>
      {children}
    </TrackMetersContext.Provider>
  );
}
