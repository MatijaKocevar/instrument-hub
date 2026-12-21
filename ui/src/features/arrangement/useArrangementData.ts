import { useMemo } from "react";

import type {
  ControlArrangementSnapshot,
  ControlMidiState,
  ControlState,
} from "../../api/client";
import {
  buildLaneTracks,
  engineSummaryFor,
  groupClipsByTrack,
  ppqOf,
  sharedRouteNames,
  timeSignatureOf,
} from "./arrangementModel";

export function useArrangementData(
  state: ControlState | null,
  arrangement: ControlArrangementSnapshot | null,
  midi: ControlMidiState | null,
) {
  const tracks = useMemo(
    () => buildLaneTracks(state, arrangement),
    [arrangement, state],
  );
  const clipMap = useMemo(
    () => groupClipsByTrack(arrangement?.clips ?? []),
    [arrangement],
  );
  const sharedRoutes = useMemo(() => sharedRouteNames(tracks), [tracks]);
  const timeSignature = useMemo(() => timeSignatureOf(state), [state]);
  const engine = useMemo(
    () => engineSummaryFor(state, arrangement),
    [arrangement, state],
  );
  const transport = state?.transport ?? null;
  const recording = state?.recording ?? null;
  const audioAssets =
    state?.arrangement?.audioAssets ?? arrangement?.audioAssets ?? [];
  const sources = midi?.routingSources ?? [];

  return {
    tracks,
    clipMap,
    sharedRoutes,
    timeSignature,
    engine,
    ppq: ppqOf(arrangement),
    transport,
    recording,
    snapTicks: arrangement?.settings.snapTicks ?? 240,
    canUndo: state?.arrangement?.canUndo ?? arrangement?.canUndo ?? false,
    canRedo: state?.arrangement?.canRedo ?? arrangement?.canRedo ?? false,
    audioAssets,
    sources,
  };
}
