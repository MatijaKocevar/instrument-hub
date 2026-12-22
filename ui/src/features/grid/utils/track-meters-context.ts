import { createContext } from "react";

import { createMeterStore, type MeterStore } from "./meter-store";

export const fallbackMeterStore = createMeterStore({ url: "" });

export const TrackMetersContext = createContext<MeterStore>(fallbackMeterStore);
