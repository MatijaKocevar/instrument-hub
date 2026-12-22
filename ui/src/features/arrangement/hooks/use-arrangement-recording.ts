import { useCallback, useMemo, useRef, useState } from "react";

import type { ArrangementTrackPatch } from "../../../api/arrangement";
import type {
  ControlRecordingState,
  ControlTransport,
} from "../../../api/client";
import {
  recordingPhaseOf,
  trackPreviewMap,
  type RecordingTrackPreview,
} from "../utils/recording-model";

interface ArrangementRecordingOptions {
  readonly recording: ControlRecordingState | null;
  readonly transport: ControlTransport | null;
  readonly onPatchTrack: (
    trackId: string,
    patch: ArrangementTrackPatch,
  ) => Promise<boolean>;
}

export interface ArrangementRecordingModel {
  readonly phase: ReturnType<typeof recordingPhaseOf>;
  readonly recordingActive: boolean;
  readonly finalizing: boolean;
  readonly error: string;
  readonly previews: ReadonlyMap<string, RecordingTrackPreview>;
  readonly armedCount: number;
  readonly busyTrackIds: ReadonlySet<string>;
  readonly patchTrack: (
    trackId: string,
    patch: ArrangementTrackPatch,
  ) => Promise<boolean>;
}

export function useArrangementRecording({
  recording,
  transport,
  onPatchTrack,
}: ArrangementRecordingOptions): ArrangementRecordingModel {
  const phase = useMemo(
    () => recordingPhaseOf(recording, transport),
    [recording, transport],
  );
  const previews = useMemo(() => trackPreviewMap(recording), [recording]);
  const recordingActive =
    phase === "count-in" || phase === "recording" || phase === "finalizing";
  const finalizing = phase === "finalizing";
  const error = recording?.error ?? "";
  const armedCount = recording?.armedTrackIds.length ?? 0;
  const [busyTrackIds, setBusyTrackIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const busyRef = useRef<Set<string>>(new Set());

  const patchTrack = useCallback(
    async (trackId: string, patch: ArrangementTrackPatch): Promise<boolean> => {
      if (busyRef.current.has(trackId)) return false;

      busyRef.current.add(trackId);
      setBusyTrackIds(new Set(busyRef.current));

      try {
        return await onPatchTrack(trackId, patch);
      } finally {
        busyRef.current.delete(trackId);
        setBusyTrackIds(new Set(busyRef.current));
      }
    },
    [onPatchTrack],
  );

  return {
    phase,
    recordingActive,
    finalizing,
    error,
    previews,
    armedCount,
    busyTrackIds,
    patchTrack,
  };
}
