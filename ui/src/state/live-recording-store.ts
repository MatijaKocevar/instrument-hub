import { useStore } from "zustand";
import { createStore } from "zustand/vanilla";

import {
  EMPTY_LIVE_RECORDING,
  type LiveRecordingFrame,
  type LiveRecordingState,
} from "./types/live-recording";
import {
  applyLiveRecordingFrames,
  resetLiveRecordingState,
} from "./utils/live-recording";

export const liveRecordingStore = createStore<LiveRecordingState>()(
  () => EMPTY_LIVE_RECORDING,
);

export function useLiveRecording<T>(
  selector: (state: LiveRecordingState) => T,
): T {
  return useStore(liveRecordingStore, selector);
}

export function applyLiveRecordingFramesToStore(
  frames: readonly LiveRecordingFrame[],
): void {
  if (frames.length === 0) return;

  liveRecordingStore.setState((current) =>
    applyLiveRecordingFrames(current, frames),
  );
}

export function resetLiveRecordingStore(): void {
  liveRecordingStore.setState(resetLiveRecordingState());
}
