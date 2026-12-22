import { createContext } from "react";

import { EMPTY_METERS, type MeterSnapshot } from "./meter-frame";

export const TrackMetersContext = createContext<MeterSnapshot>(EMPTY_METERS);
