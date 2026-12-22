import type { ArrangementClipPatch } from "../../../api/arrangement";
import type { ControlArrangementAudioClip } from "../../../api/client";
import { MAX_GAIN_DB, MIN_GAIN_DB } from "./clip-fields";
import { clampFades, samplesPerTick } from "./trim-audio";

export interface AudioFieldResult {
  readonly patch: ArrangementClipPatch | null;
  readonly error: string | null;
}

function fail(error: string): AudioFieldResult {
  return { patch: null, error };
}

function unchanged(): AudioFieldResult {
  return { patch: null, error: null };
}

function durationLimits(
  bpm: number,
  ppq: number,
): { readonly bpm: number; readonly ppq: number } {
  return { bpm: bpm > 0 ? bpm : 120, ppq: ppq > 0 ? ppq : 960 };
}

export function secondsForTicks(
  ticks: number,
  bpm: number,
  ppq: number,
): number {
  const safe = durationLimits(bpm, ppq);

  return (ticks / safe.ppq) * (60 / safe.bpm);
}

export function ticksForSeconds(
  seconds: number,
  bpm: number,
  ppq: number,
): number {
  const safe = durationLimits(bpm, ppq);

  return Math.round((seconds * safe.bpm * safe.ppq) / 60);
}

function fadesFor(
  clip: ControlArrangementAudioClip,
  lengthTicks: number,
): Pick<ControlArrangementAudioClip, "fadeInTicks" | "fadeOutTicks"> {
  return clampFades(clip.fadeInTicks, clip.fadeOutTicks, lengthTicks);
}

function buildPatch(patch: ArrangementClipPatch): AudioFieldResult {
  const keys = Object.keys(patch);

  if (keys.length === 0) return unchanged();

  return { patch, error: null };
}

export function trimStartTicksPatchFor(
  clip: ControlArrangementAudioClip,
  newStartTick: number,
  assetLengthSamples: number | null,
): AudioFieldResult {
  if (!Number.isInteger(newStartTick) || newStartTick < 0)
    return fail("Trim start must be 0 or more whole ticks");

  const deltaTicks = newStartTick - clip.startTick;
  const deltaSamples = Math.round(deltaTicks * samplesPerTick(clip));
  const sourceOffsetSamples = clip.sourceOffsetSamples + deltaSamples;
  const lengthSamples = clip.lengthSamples - deltaSamples;
  const lengthTicks = clip.lengthTicks - deltaTicks;

  if (sourceOffsetSamples < 0)
    return fail("Cannot trim past the start of the audio asset");

  if (lengthSamples < 1)
    return fail("Audio clip must keep at least one sample");

  if (lengthTicks < 1) return fail("Length must be at least 1 tick");

  if (
    assetLengthSamples !== null &&
    assetLengthSamples > 0 &&
    sourceOffsetSamples + lengthSamples > assetLengthSamples
  )
    return fail(
      `Audio source ends after ${String(assetLengthSamples)} samples on this asset`,
    );

  if (
    deltaTicks === 0 &&
    sourceOffsetSamples === clip.sourceOffsetSamples &&
    lengthSamples === clip.lengthSamples
  )
    return unchanged();

  const fades = fadesFor(clip, lengthTicks);

  return buildPatch({
    startTick: newStartTick,
    lengthTicks,
    sourceOffsetSamples,
    lengthSamples,
    fadeInTicks: fades.fadeInTicks,
    fadeOutTicks: fades.fadeOutTicks,
  });
}

export function trimEndTicksPatchFor(
  clip: ControlArrangementAudioClip,
  newEndTick: number,
  assetLengthSamples: number | null,
): AudioFieldResult {
  if (!Number.isInteger(newEndTick) || newEndTick < clip.startTick + 1)
    return fail(
      `Trim end must be at least ${String(clip.startTick + 1)} ticks`,
    );

  const lengthTicks = newEndTick - clip.startTick;
  const deltaTicks = lengthTicks - clip.lengthTicks;
  const deltaSamples = Math.round(deltaTicks * samplesPerTick(clip));
  const lengthSamples = clip.lengthSamples + deltaSamples;

  if (lengthSamples < 1)
    return fail("Audio clip must keep at least one sample");

  if (deltaSamples > 0) {
    if (assetLengthSamples === null || assetLengthSamples <= 0)
      return fail(
        "Cannot extend audio clip while its asset length is unavailable",
      );

    const available = assetLengthSamples - clip.sourceOffsetSamples;

    if (lengthSamples > available)
      return fail(
        `Audio source ends after ${String(Math.max(0, available))} samples on this clip`,
      );
  }

  if (deltaTicks === 0 && lengthSamples === clip.lengthSamples)
    return unchanged();

  const fades = fadesFor(clip, lengthTicks);

  return buildPatch({
    lengthTicks,
    lengthSamples,
    fadeInTicks: fades.fadeInTicks,
    fadeOutTicks: fades.fadeOutTicks,
  });
}

export function trimStartSamplesPatchFor(
  clip: ControlArrangementAudioClip,
  newOffsetSamples: number,
  assetLengthSamples: number | null,
): AudioFieldResult {
  if (!Number.isInteger(newOffsetSamples) || newOffsetSamples < 0)
    return fail("Source offset must be 0 or more whole samples");

  const deltaSamples = newOffsetSamples - clip.sourceOffsetSamples;
  const lengthSamples = clip.lengthSamples - deltaSamples;

  if (lengthSamples < 1)
    return fail("Audio clip must keep at least one sample");

  if (
    assetLengthSamples !== null &&
    assetLengthSamples > 0 &&
    newOffsetSamples + lengthSamples > assetLengthSamples
  )
    return fail(
      `Audio source ends after ${String(assetLengthSamples)} samples on this asset`,
    );

  const deltaTicks = Math.round(deltaSamples / samplesPerTick(clip));
  const newStartTick = clip.startTick + deltaTicks;

  if (newStartTick < 0)
    return fail("Cannot trim before the start of the timeline");

  const lengthTicks = clip.lengthTicks - deltaTicks;

  if (lengthTicks < 1) return fail("Length must be at least 1 tick");

  if (deltaSamples === 0) return unchanged();

  const fades = fadesFor(clip, lengthTicks);

  return buildPatch({
    startTick: newStartTick,
    lengthTicks,
    sourceOffsetSamples: newOffsetSamples,
    lengthSamples,
    fadeInTicks: fades.fadeInTicks,
    fadeOutTicks: fades.fadeOutTicks,
  });
}

export function trimEndSamplesPatchFor(
  clip: ControlArrangementAudioClip,
  newLengthSamples: number,
  assetLengthSamples: number | null,
): AudioFieldResult {
  if (!Number.isInteger(newLengthSamples) || newLengthSamples < 1)
    return fail("Length must be at least one whole sample");

  const deltaSamples = newLengthSamples - clip.lengthSamples;

  if (deltaSamples === 0) return unchanged();

  if (deltaSamples > 0) {
    if (assetLengthSamples === null || assetLengthSamples <= 0)
      return fail(
        "Cannot extend audio clip while its asset length is unavailable",
      );

    const available = assetLengthSamples - clip.sourceOffsetSamples;

    if (newLengthSamples > available)
      return fail(
        `Audio source ends after ${String(Math.max(0, available))} samples on this clip`,
      );
  }

  const deltaTicks = Math.round(deltaSamples / samplesPerTick(clip));
  const lengthTicks = clip.lengthTicks + deltaTicks;

  if (lengthTicks < 1) return fail("Length must be at least 1 tick");

  const fades = fadesFor(clip, lengthTicks);

  return buildPatch({
    lengthTicks,
    lengthSamples: newLengthSamples,
    fadeInTicks: fades.fadeInTicks,
    fadeOutTicks: fades.fadeOutTicks,
  });
}

export function gainPatchResultFor(
  clip: ControlArrangementAudioClip,
  gainDb: number,
): AudioFieldResult {
  if (!Number.isFinite(gainDb) || gainDb < MIN_GAIN_DB || gainDb > MAX_GAIN_DB)
    return fail(
      `Gain must be between ${String(MIN_GAIN_DB)} and ${String(MAX_GAIN_DB)} dB`,
    );

  const rounded = Math.round(gainDb * 100) / 100;

  return rounded === clip.gainDb
    ? unchanged()
    : { patch: { gainDb: rounded }, error: null };
}
