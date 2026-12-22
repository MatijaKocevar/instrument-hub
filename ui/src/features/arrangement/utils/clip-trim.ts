import type { ControlArrangementClip } from "../../../api/client";
import type { SnapSettings } from "./pointer";
import type { ClipTrimEdge } from "./clip-drag";
import type { TrimPlan } from "./trim-types";
import { trimAudio } from "./trim-audio";
import { trimMidi } from "./trim-midi";

export { clampFades, maxAudioLengthTicks, samplesPerTick } from "./trim-audio";
export type { TrimPlan } from "./trim-types";

export function planTrimClip(
  clip: ControlArrangementClip,
  edge: ClipTrimEdge,
  rawTick: number,
  snap: SnapSettings,
  assetLengthSamples: number | null,
): TrimPlan {
  return clip.type === "audio"
    ? trimAudio(clip, edge, rawTick, snap, assetLengthSamples)
    : trimMidi(clip, edge, rawTick, snap);
}
