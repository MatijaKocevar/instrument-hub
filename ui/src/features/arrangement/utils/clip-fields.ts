import type { ArrangementClipPatch } from "../../../api/arrangement";
import type {
  ControlArrangementAudioClip,
  ControlArrangementClip,
  ControlArrangementMidiClip,
} from "../../../api/client";
import { planTrimClip } from "./clip-trim";

export const MAX_CLIP_NAME_LENGTH = 120;
export const MIN_GAIN_DB = -60;
export const MAX_GAIN_DB = 24;

export interface FieldResult {
  readonly patch: ArrangementClipPatch | null;
  readonly error: string | null;
}

function fail(error: string): FieldResult {
  return { patch: null, error };
}

export function parseNumericField(text: string): number | null {
  const trimmed = text.trim();

  if (trimmed.length === 0) return null;

  const value = Number(trimmed);

  return Number.isFinite(value) ? value : null;
}

export function validateClipName(value: string): string | null {
  const trimmed = value.trim();

  if (trimmed.length === 0) return "Name is required";

  if (trimmed.length > MAX_CLIP_NAME_LENGTH)
    return `Name must be at most ${String(MAX_CLIP_NAME_LENGTH)} characters`;

  return null;
}

export function namePatchFor(
  clip: ControlArrangementClip,
  value: string,
): FieldResult {
  const error = validateClipName(value);

  if (error !== null) return fail(error);

  const name = value.trim();

  return name === clip.name
    ? { patch: null, error: null }
    : { patch: { name }, error: null };
}

export function startPatchFor(startTick: number): FieldResult {
  if (!Number.isFinite(startTick) || startTick < 0)
    return fail("Start must be 0 or more ticks");

  if (startTick > 1_000_000_000_000_000)
    return fail("Start exceeds the timeline limit");

  return { patch: null, error: null };
}

export function lengthPatchFor(
  clip: ControlArrangementClip,
  newLengthTicks: number,
  assetLengthSamples: number | null,
): FieldResult {
  if (!Number.isFinite(newLengthTicks) || newLengthTicks < 1)
    return fail("Length must be at least 1 tick");

  if (!Number.isInteger(newLengthTicks))
    return fail("Length must be a whole number of ticks");

  if (newLengthTicks === clip.lengthTicks) return { patch: null, error: null };

  if (clip.type === "midi") {
    if (newLengthTicks > 1_000_000_000_000_000 - clip.startTick)
      return fail("Length exceeds the timeline limit");

    const plan = planTrimClip(
      clip,
      "end",
      clip.startTick + newLengthTicks,
      { enabled: false, ticks: 1 },
      null,
    );

    return { patch: plan.patch, error: null };
  }

  const asset = clip as ControlArrangementAudioClip;
  const samples = Math.round(
    (newLengthTicks * asset.recordedSampleRate * 60) /
      ((asset.recordedBpm > 0 ? asset.recordedBpm : 120) * 960),
  );

  if (assetLengthSamples !== null && assetLengthSamples > 0) {
    const available = assetLengthSamples - asset.sourceOffsetSamples;

    if (samples > available)
      return fail(
        `Audio source ends after ${String(Math.floor(available))} samples on this clip`,
      );
  }

  if (samples < 1) return fail("Audio clip must keep at least one sample");

  if (
    newLengthTicks > clip.lengthTicks &&
    (assetLengthSamples === null || assetLengthSamples <= 0)
  )
    return fail(
      "Cannot extend audio clip while its asset length is unavailable",
    );

  const plan = planTrimClip(
    clip,
    "end",
    clip.startTick + newLengthTicks,
    { enabled: false, ticks: 1 },
    assetLengthSamples,
  );

  return { patch: plan.patch, error: null };
}

export function gainPatchFor(
  clip: ControlArrangementAudioClip,
  gainDb: number,
): FieldResult {
  if (!Number.isFinite(gainDb))
    return fail(
      `Gain must be between ${String(MIN_GAIN_DB)} and ${String(MAX_GAIN_DB)} dB`,
    );

  if (gainDb < MIN_GAIN_DB || gainDb > MAX_GAIN_DB)
    return fail(
      `Gain must be between ${String(MIN_GAIN_DB)} and ${String(MAX_GAIN_DB)} dB`,
    );

  return gainDb === clip.gainDb
    ? { patch: null, error: null }
    : { patch: { gainDb: Math.round(gainDb * 100) / 100 }, error: null };
}

export function fadesPatchFor(
  clip: ControlArrangementAudioClip,
  fadeInTicks: number,
  fadeOutTicks: number,
): FieldResult {
  if (
    !Number.isInteger(fadeInTicks) ||
    !Number.isInteger(fadeOutTicks) ||
    fadeInTicks < 0 ||
    fadeOutTicks < 0
  )
    return fail("Fades must be non-negative whole ticks");

  if (fadeInTicks + fadeOutTicks > clip.lengthTicks)
    return fail("Fade in + fade out must fit inside the clip length");

  const patch: ArrangementClipPatch = {};

  if (fadeInTicks !== clip.fadeInTicks) patch.fadeInTicks = fadeInTicks;

  if (fadeOutTicks !== clip.fadeOutTicks) patch.fadeOutTicks = fadeOutTicks;

  return Object.keys(patch).length === 0
    ? { patch: null, error: null }
    : { patch, error: null };
}

export function loopPatchFor(
  clip: ControlArrangementMidiClip,
  enabled: boolean,
  loopEndTicks: number,
): FieldResult {
  if (!enabled)
    return clip.loopLengthTicks === undefined
      ? { patch: null, error: null }
      : { patch: { loopLengthTicks: null }, error: null };

  if (
    !Number.isInteger(loopEndTicks) ||
    loopEndTicks < 1 ||
    loopEndTicks > clip.lengthTicks
  )
    return fail(
      `Loop end must be between 1 and ${String(clip.lengthTicks)} ticks`,
    );

  return clip.loopLengthTicks === loopEndTicks
    ? { patch: null, error: null }
    : { patch: { loopLengthTicks: loopEndTicks }, error: null };
}
