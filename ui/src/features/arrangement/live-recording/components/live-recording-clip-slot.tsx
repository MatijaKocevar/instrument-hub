import type { ReactElement } from "react";

import { useLiveRecording } from "../../../../state/live-recording-store";
import type { LiveRecordingClip } from "../../utils/recording-model";
import { RecordingLiveClip } from "../../components/recording-live-clip";
import { LiveMidiRecordingClip } from "./live-midi-recording-clip";

interface LiveRecordingClipSlotProps {
  readonly trackId: string;
  readonly ppq: number;
  readonly pixelsPerQuarter: number;
  readonly fallbackClip: LiveRecordingClip | null;
  readonly fallbackLive: boolean;
}

export function LiveRecordingClipSlot({
  trackId,
  ppq,
  pixelsPerQuarter,
  fallbackClip,
  fallbackLive,
}: LiveRecordingClipSlotProps): ReactElement | null {
  const liveTrack = useLiveRecording((state) => state.tracks[trackId]);
  const liveActive = useLiveRecording((state) => state.active);

  if (liveActive && liveTrack !== undefined)
    return (
      <LiveMidiRecordingClip
        track={liveTrack}
        ppq={ppq}
        pixelsPerQuarter={pixelsPerQuarter}
      />
    );

  if (fallbackClip === null) return null;

  return (
    <RecordingLiveClip
      clip={fallbackClip}
      ppq={ppq}
      pixelsPerQuarter={pixelsPerQuarter}
      live={fallbackLive}
    />
  );
}
