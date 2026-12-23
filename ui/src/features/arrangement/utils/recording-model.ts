import type {
  ControlArrangementMidiClip,
  ControlRecordingState,
  ControlTransport,
} from "../../../api/client";
import type {
  ArrangementEngineSummary,
  ArrangementLaneTrack,
} from "../types/arrangement-types";

export type RecordingPhase =
  "idle" | "armed" | "count-in" | "recording" | "finalizing" | "error";

export type RecordingTrackPreview = ControlRecordingState["tracks"][number];

export interface LiveRecordingClip {
  readonly trackId: string;
  readonly clipType: "midi" | "audio";
  readonly startTick: number;
  readonly lengthTicks: number;
  readonly liveLengthTicks: number;
  readonly noteCount: number;
  readonly audioLevel: number;
  readonly glitch: boolean;
  readonly previewClip: ControlArrangementMidiClip | null;
}

export function recordingPhaseOf(
  recording: ControlRecordingState | null,
  transport: ControlTransport | null,
): RecordingPhase {
  const error = recording?.error.trim() ?? "";

  if (recording?.state === "error" || error.length > 0) return "error";

  if (recording?.state === "finalizing" || recording?.finalizing === true)
    return "finalizing";

  if (
    recording?.state === "count-in" ||
    (recording?.active === true && recording.countingIn === true) ||
    (transport?.recording === true && transport.countingIn === true)
  )
    return "count-in";

  if (
    recording?.active === true ||
    recording?.recording === true ||
    transport?.recording === true
  )
    return "recording";

  if (
    recording?.state === "armed" ||
    (recording?.armedTrackIds.length ?? 0) > 0
  )
    return "armed";

  return "idle";
}

export function isRecordingBusyPhase(phase: RecordingPhase): boolean {
  return (
    phase === "count-in" || phase === "recording" || phase === "finalizing"
  );
}

export function trackRecordingDisabledReason(
  track: ArrangementLaneTrack,
  engine: ArrangementEngineSummary,
  phase: RecordingPhase,
): string | null {
  if (isRecordingBusyPhase(phase))
    return "Stop recording before changing track recording settings";
  if (!engine.active) return "Activating arrangement mode…";
  if (engine.state === "error")
    return engine.error.length > 0
      ? engine.error
      : "Arrangement engine reported an error";
  if (engine.state === "warming" || !engine.ready)
    return "Preparing instruments…";
  if (track.engineError.length > 0) return track.engineError;
  if (track.empty) return "No instrument or audio source on this track";

  return null;
}

export function overdubDisabledReason(
  track: ArrangementLaneTrack,
  baseReason: string | null,
): string | null {
  if (baseReason !== null) return baseReason;

  if (track.recordMode !== "midi")
    return "Overdub applies to MIDI loop recording; audio takes keep the latest loop pass";

  return null;
}

export function formatRecordingDuration(
  ticks: number,
  ppq: number,
  bpm: number,
): string {
  const safePpq = ppq > 0 ? ppq : 960;
  const safeBpm = bpm > 0 ? bpm : 120;
  const seconds = (Math.max(0, ticks) / safePpq) * (60 / safeBpm);
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds - minutes * 60;
  const whole = Math.floor(remainder);
  const tenths = Math.floor((remainder - whole) * 10);

  return `${String(minutes)}:${String(whole).padStart(2, "0")}.${String(tenths)}`;
}

export function trackPreviewMap(
  recording: ControlRecordingState | null,
): ReadonlyMap<string, RecordingTrackPreview> {
  return new Map(
    (recording?.tracks ?? []).map((preview) => [preview.trackId, preview]),
  );
}

export function liveRecordingClipFor(
  track: ArrangementLaneTrack,
  preview: RecordingTrackPreview | undefined,
  phase: RecordingPhase,
): LiveRecordingClip | null {
  if (preview === undefined) return null;
  if (phase !== "recording" && phase !== "finalizing") return null;
  if (!preview.armed) return null;

  const isMidi = preview.recordMode === "midi";
  const liveLength = Math.max(0, preview.liveLengthTicks);
  const clipLength = Math.max(
    1,
    preview.clipLengthTicks,
    liveLength,
    isMidi ? preview.preview.lengthTicks : 0,
  );
  const previewClip: ControlArrangementMidiClip | null = isMidi
    ? {
        ...preview.preview,
        lengthTicks: clipLength,
        notes: preview.preview.notes ?? [],
        sustain: preview.preview.sustain ?? [],
      }
    : null;

  return {
    trackId: track.id,
    clipType: isMidi ? "midi" : "audio",
    startTick: Math.max(0, preview.clipStartTick),
    lengthTicks: clipLength,
    liveLengthTicks: liveLength,
    noteCount: preview.noteCount,
    audioLevel: preview.audioLevel,
    glitch: preview.audioGlitch || preview.overflow,
    previewClip,
  };
}
