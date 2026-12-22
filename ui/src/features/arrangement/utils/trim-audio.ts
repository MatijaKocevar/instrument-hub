import type { ArrangementClipPatch } from "../../../api/arrangement";
import type { ControlArrangementAudioClip } from "../../../api/client";
import { PPQ_TICKS_PER_QUARTER } from "./timeline-model";
import type { SnapSettings } from "./pointer";
import { minimumClipTicks, snapTickWith } from "./snap";
import type { ClipTrimEdge } from "./clip-drag";
import type { TrimPlan } from "./trim-types";

export function samplesPerTick(
  clip: Pick<ControlArrangementAudioClip, "recordedSampleRate" | "recordedBpm">,
): number {
  const bpm = clip.recordedBpm > 0 ? clip.recordedBpm : 120;
  const rate = clip.recordedSampleRate > 0 ? clip.recordedSampleRate : 48000;

  return (rate * 60) / (bpm * PPQ_TICKS_PER_QUARTER);
}

export function maxAudioLengthTicks(
  clip: ControlArrangementAudioClip,
  assetLengthSamples: number | null,
): number {
  if (assetLengthSamples === null || assetLengthSamples <= 0)
    return clip.lengthTicks;

  const tail = Math.max(
    0,
    assetLengthSamples - (clip.sourceOffsetSamples + clip.lengthSamples),
  );
  const extraTicks = Math.floor(tail / samplesPerTick(clip));

  return clip.lengthTicks + extraTicks;
}

export function clampFades(
  fadeInTicks: number,
  fadeOutTicks: number,
  lengthTicks: number,
): { fadeInTicks: number; fadeOutTicks: number } {
  const fadeIn = Math.min(Math.max(0, fadeInTicks), Math.max(0, lengthTicks));
  const fadeOut = Math.min(
    Math.max(0, fadeOutTicks),
    Math.max(0, lengthTicks - fadeIn),
  );

  return { fadeInTicks: fadeIn, fadeOutTicks: fadeOut };
}

export function trimAudio(
  clip: ControlArrangementAudioClip,
  edge: ClipTrimEdge,
  rawTick: number,
  snap: SnapSettings,
  assetLengthSamples: number | null,
): TrimPlan {
  const spt = samplesPerTick(clip);
  const minTicks = minimumClipTicks(clip.lengthTicks, snap);
  const oldEnd = clip.startTick + clip.lengthTicks;
  const snapped = Math.round(snapTickWith(snap, rawTick));
  let startTick = clip.startTick;
  let endTick = oldEnd;
  let deltaSamples = 0;

  if (edge === "start") {
    const maxOut = Math.floor(clip.sourceOffsetSamples / spt);
    const maxIn = Math.floor((clip.lengthSamples - 1) / spt);
    const earliest = Math.max(0, clip.startTick - maxOut);
    const latest = Math.min(oldEnd - minTicks, clip.startTick + maxIn);
    startTick = Math.max(earliest, Math.min(latest, snapped));
    deltaSamples = Math.round((startTick - clip.startTick) * spt);
    deltaSamples = Math.max(
      -clip.sourceOffsetSamples,
      Math.min(clip.lengthSamples - 1, deltaSamples),
    );
  } else {
    const tail =
      assetLengthSamples === null || assetLengthSamples <= 0
        ? 0
        : Math.max(
            0,
            assetLengthSamples -
              (clip.sourceOffsetSamples + clip.lengthSamples),
          );
    const maxExtend = Math.floor(tail / spt);
    const maxIn = Math.floor((clip.lengthSamples - 1) / spt);
    const latest = oldEnd + maxExtend;
    const earliest = Math.max(clip.startTick + minTicks, oldEnd - maxIn);
    endTick = Math.max(earliest, Math.min(latest, snapped));
    deltaSamples = Math.round((endTick - oldEnd) * spt);
    deltaSamples = Math.max(
      -(clip.lengthSamples - 1),
      Math.min(tail, deltaSamples),
    );
  }

  const lengthTicks = Math.max(1, endTick - startTick);
  const sourceOffsetSamples =
    clip.sourceOffsetSamples + (edge === "start" ? deltaSamples : 0);
  const lengthSamples =
    edge === "start"
      ? clip.lengthSamples - deltaSamples
      : clip.lengthSamples + deltaSamples;
  const fades = clampFades(clip.fadeInTicks, clip.fadeOutTicks, lengthTicks);
  const previewClip: ControlArrangementAudioClip = {
    ...clip,
    startTick,
    lengthTicks,
    sourceOffsetSamples,
    lengthSamples,
    fadeInTicks: fades.fadeInTicks,
    fadeOutTicks: fades.fadeOutTicks,
  };
  const changed =
    edge === "start"
      ? startTick !== clip.startTick ||
        lengthTicks !== clip.lengthTicks ||
        sourceOffsetSamples !== clip.sourceOffsetSamples ||
        lengthSamples !== clip.lengthSamples
      : lengthTicks !== clip.lengthTicks ||
        lengthSamples !== clip.lengthSamples;
  const patch: ArrangementClipPatch = {
    ...(edge === "start" ? { startTick } : {}),
    lengthTicks,
    sourceOffsetSamples,
    lengthSamples,
    fadeInTicks: fades.fadeInTicks,
    fadeOutTicks: fades.fadeOutTicks,
  };

  return {
    previewClip,
    patch,
    guideTick: edge === "start" ? startTick : endTick,
    changed,
  };
}
