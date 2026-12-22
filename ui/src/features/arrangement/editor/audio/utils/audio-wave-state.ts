import type {
  ControlArrangementAudioAsset,
  ControlWaveformPeak,
} from "../../../../../api/client";
import type { PeakSanitization } from "../../../utils/audio-waveform";

export type AudioWaveStateKind = "ready" | "loading" | "placeholder" | "error";

export interface AudioWaveState {
  readonly kind: AudioWaveStateKind;
  readonly message: string;
  readonly detail: string;
}

export function resolveAudioWaveState(
  asset: ControlArrangementAudioAsset | undefined,
  peaks: readonly ControlWaveformPeak[] | undefined,
  peakError: string,
  sanitized: PeakSanitization,
): AudioWaveState {
  if (asset === undefined)
    return {
      kind: "error",
      message: "Audio asset metadata is unavailable for this clip.",
      detail:
        "The clip metadata can still be edited, but the waveform cannot be drawn.",
    };

  if (asset.error.length > 0)
    return {
      kind: "error",
      message: "Audio media is unavailable.",
      detail: asset.error,
    };

  if (peakError.length > 0)
    return {
      kind: "error",
      message: "Waveform peaks could not be loaded.",
      detail: peakError,
    };

  if (sanitized.state === "corrupt")
    return {
      kind: "error",
      message: "Waveform peaks are corrupt.",
      detail:
        sanitized.error ??
        "The peak buckets are malformed and cannot be displayed.",
    };

  if (sanitized.state === "empty")
    return {
      kind: "error",
      message: "No waveform peaks are available.",
      detail:
        sanitized.error ?? "This audio asset has no peak buckets to draw.",
    };

  if (sanitized.state === "ready")
    return { kind: "ready", message: "", detail: "" };

  if (asset.decodeStatus === "error")
    return {
      kind: "error",
      message: "Audio media failed to decode.",
      detail: asset.error.length > 0 ? asset.error : "Unknown decode error.",
    };

  if (peaks === undefined && asset.decodeStatus === "ready")
    return {
      kind: "loading",
      message: "Loading waveform peaks…",
      detail: "Fetching peak buckets for this audio asset.",
    };

  return {
    kind: "placeholder",
    message: "Waiting for audio media…",
    detail: "The waveform appears once the asset finishes loading.",
  };
}
