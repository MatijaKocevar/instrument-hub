import { useContext } from "react";

import type { MeterStore } from "../utils/meter-store";
import { TrackMetersContext } from "../utils/track-meters-context";

export function useMeterStore(): MeterStore {
  return useContext(TrackMetersContext);
}
