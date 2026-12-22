import type {
  ControlArrangementAudioAsset,
  ControlArrangementClip,
  ControlWaveformPeak,
} from "../../../api/client";
import type { ArrangementLaneTrack } from "../types/arrangement-types";
import type { RecordingTrackPreview } from "../utils/recording-model";

export function sameStringArray(
  left: readonly string[],
  right: readonly string[],
): boolean {
  if (left === right) return true;
  if (left.length !== right.length) return false;

  for (let index = 0; index < left.length; index += 1) {
    if (left[index] !== right[index]) return false;
  }

  return true;
}

export function sameStringSet(
  left: ReadonlySet<string>,
  right: ReadonlySet<string>,
): boolean {
  if (left === right) return true;
  if (left.size !== right.size) return false;

  for (const value of left) {
    if (!right.has(value)) return false;
  }

  return true;
}

export function sameTrack(
  left: ArrangementLaneTrack,
  right: ArrangementLaneTrack,
): boolean {
  if (left === right) return true;

  return (
    left.index === right.index &&
    left.id === right.id &&
    left.name === right.name &&
    left.slot === right.slot &&
    left.colour === right.colour &&
    left.instrumentName === right.instrumentName &&
    left.empty === right.empty &&
    left.selected === right.selected &&
    left.gain === right.gain &&
    left.volumeDb === right.volumeDb &&
    left.pan === right.pan &&
    left.mute === right.mute &&
    left.solo === right.solo &&
    left.audible === right.audible &&
    left.armed === right.armed &&
    left.monitored === right.monitored &&
    left.recordMode === right.recordMode &&
    left.overdub === right.overdub &&
    left.midiInput.source === right.midiInput.source &&
    left.midiInput.channel === right.midiInput.channel &&
    left.midiActivity.count === right.midiActivity.count &&
    left.midiActivity.lastActivityMs === right.midiActivity.lastActivityMs &&
    left.engineReady === right.engineReady &&
    left.engineWarming === right.engineWarming &&
    left.engineError === right.engineError
  );
}

export function sameMixTrack(
  left: ArrangementLaneTrack,
  right: ArrangementLaneTrack,
): boolean {
  if (left === right) return true;

  return (
    left.index === right.index &&
    left.id === right.id &&
    left.name === right.name &&
    left.slot === right.slot &&
    left.empty === right.empty &&
    left.gain === right.gain &&
    left.volumeDb === right.volumeDb &&
    left.pan === right.pan &&
    left.mute === right.mute &&
    left.solo === right.solo &&
    left.audible === right.audible
  );
}

export function sameLaneTrack(
  left: ArrangementLaneTrack,
  right: ArrangementLaneTrack,
): boolean {
  if (left === right) return true;

  return (
    left.index === right.index &&
    left.id === right.id &&
    left.name === right.name &&
    left.colour === right.colour &&
    left.empty === right.empty &&
    left.gain === right.gain &&
    left.mute === right.mute &&
    left.solo === right.solo &&
    left.audible === right.audible &&
    left.armed === right.armed
  );
}

export function sameClip(
  left: ControlArrangementClip,
  right: ControlArrangementClip,
): boolean {
  if (left === right) return true;

  if (
    left.id !== right.id ||
    left.type !== right.type ||
    left.trackId !== right.trackId ||
    left.startTick !== right.startTick ||
    left.lengthTicks !== right.lengthTicks ||
    left.name !== right.name ||
    left.colour !== right.colour ||
    left.muted !== right.muted
  )
    return false;

  if (left.type === "midi" && right.type === "midi")
    return (
      left.loopLengthTicks === right.loopLengthTicks &&
      left.notes === right.notes &&
      left.sustain === right.sustain
    );

  if (left.type === "audio" && right.type === "audio")
    return (
      left.assetId === right.assetId &&
      left.sourceOffsetSamples === right.sourceOffsetSamples &&
      left.lengthSamples === right.lengthSamples &&
      left.recordedSampleRate === right.recordedSampleRate &&
      left.recordedBpm === right.recordedBpm &&
      left.gainDb === right.gainDb &&
      left.fadeInTicks === right.fadeInTicks &&
      left.fadeOutTicks === right.fadeOutTicks
    );

  return false;
}

export function sameClipList(
  left: readonly ControlArrangementClip[],
  right: readonly ControlArrangementClip[],
): boolean {
  if (left === right) return true;
  if (left.length !== right.length) return false;

  for (let index = 0; index < left.length; index += 1) {
    const leftClip = left[index];
    const rightClip = right[index];

    if (
      leftClip === undefined ||
      rightClip === undefined ||
      !sameClip(leftClip, rightClip)
    )
      return false;
  }

  return true;
}

export function sameAudioAsset(
  left: ControlArrangementAudioAsset,
  right: ControlArrangementAudioAsset,
): boolean {
  if (left === right) return true;

  return (
    left.id === right.id &&
    left.channels === right.channels &&
    left.lengthSamples === right.lengthSamples &&
    left.peakBucketFrames === right.peakBucketFrames &&
    left.decodeStatus === right.decodeStatus &&
    left.error === right.error
  );
}

export function sameAudioAssets(
  left: readonly ControlArrangementAudioAsset[],
  right: readonly ControlArrangementAudioAsset[],
): boolean {
  if (left === right) return true;
  if (left.length !== right.length) return false;

  for (let index = 0; index < left.length; index += 1) {
    const leftAsset = left[index];
    const rightAsset = right[index];

    if (
      leftAsset === undefined ||
      rightAsset === undefined ||
      !sameAudioAsset(leftAsset, rightAsset)
    )
      return false;
  }

  return true;
}

export function samePeakRecord(
  left: Readonly<Record<string, readonly ControlWaveformPeak[]>>,
  right: Readonly<Record<string, readonly ControlWaveformPeak[]>>,
): boolean {
  if (left === right) return true;

  const leftKeys = Object.keys(left);
  const rightKeys = Object.keys(right);

  if (leftKeys.length !== rightKeys.length) return false;

  for (const key of leftKeys) {
    if (left[key] !== right[key]) return false;
  }

  return true;
}

export function sameStringRecord(
  left: Readonly<Record<string, string>>,
  right: Readonly<Record<string, string>>,
): boolean {
  if (left === right) return true;

  const leftKeys = Object.keys(left);
  const rightKeys = Object.keys(right);

  if (leftKeys.length !== rightKeys.length) return false;

  for (const key of leftKeys) {
    if (left[key] !== right[key]) return false;
  }

  return true;
}

export function sameRecordingPreview(
  left: RecordingTrackPreview | undefined,
  right: RecordingTrackPreview | undefined,
): boolean {
  if (left === right) return true;
  if (left === undefined || right === undefined) return false;

  const previewsEqual =
    left.recordMode === "audio" ? true : sameClip(left.preview, right.preview);

  return (
    left.trackId === right.trackId &&
    left.armed === right.armed &&
    left.recordMode === right.recordMode &&
    left.clipStartTick === right.clipStartTick &&
    left.clipLengthTicks === right.clipLengthTicks &&
    left.liveLengthTicks === right.liveLengthTicks &&
    left.noteCount === right.noteCount &&
    left.audioLevel === right.audioLevel &&
    left.audioGlitch === right.audioGlitch &&
    left.overflow === right.overflow &&
    previewsEqual
  );
}
