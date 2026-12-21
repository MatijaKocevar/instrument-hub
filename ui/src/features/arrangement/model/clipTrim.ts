import type { ControlArrangementClip } from "../../../api/client";
import type { SnapSettings } from "./pointer";
import type { ClipTrimEdge } from "./clipDrag";
import type { TrimPlan } from "./trimTypes";
import { trimAudio } from "./trimAudio";
import { trimMidi } from "./trimMidi";

export { clampFades, maxAudioLengthTicks, samplesPerTick } from "./trimAudio";
export type { TrimPlan } from "./trimTypes";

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
