import type { ArrangementClipCreateInput } from "../../../api/arrangement";
import type { ControlArrangementClip } from "../../../api/client";
import type { ArrangementLaneTrack } from "../types/arrangement-types";
import { isClipCompatibleWithTrack } from "./clip-drag";

export interface ClipClipboardState {
  readonly clips: readonly ControlArrangementClip[];
  readonly anchorTick: number;
}

export interface PastePlanItem {
  readonly id: string;
  readonly trackId: string;
  readonly clip: ArrangementClipCreateInput;
}

export interface PastePlan {
  readonly items: readonly PastePlanItem[];
  readonly skipped: readonly string[];
}

export function createClipClipboard(
  clips: readonly ControlArrangementClip[],
): ClipClipboardState | null {
  if (clips.length === 0) return null;

  const anchorTick = Math.min(...clips.map((clip) => clip.startTick));

  return { clips: [...clips], anchorTick };
}

function createInputFor(
  clip: ControlArrangementClip,
  id: string,
  trackId: string,
  startTick: number,
): ArrangementClipCreateInput {
  if (clip.type === "midi")
    return {
      id,
      type: "midi",
      trackId,
      startTick,
      lengthTicks: clip.lengthTicks,
      ...(clip.loopLengthTicks === undefined
        ? {}
        : { loopLengthTicks: clip.loopLengthTicks }),
      name: clip.name,
      colour: clip.colour,
      muted: clip.muted,
      notes: clip.notes.map((note) => ({
        startTick: note.startTick,
        durationTicks: note.durationTicks,
        pitch: note.pitch,
        velocity: note.velocity,
        channel: note.channel,
      })),
      sustain: clip.sustain.map((event) => ({
        tick: event.tick,
        value: event.value,
      })),
    };

  return {
    id,
    type: "audio",
    trackId,
    startTick,
    lengthTicks: clip.lengthTicks,
    assetId: clip.assetId,
    sourceOffsetSamples: clip.sourceOffsetSamples,
    lengthSamples: clip.lengthSamples,
    recordedSampleRate: clip.recordedSampleRate,
    recordedBpm: clip.recordedBpm,
    gainDb: clip.gainDb,
    fadeInTicks: clip.fadeInTicks,
    fadeOutTicks: clip.fadeOutTicks,
    name: clip.name,
    colour: clip.colour,
    muted: clip.muted,
  };
}

export function planPaste(
  clipboard: ClipClipboardState,
  anchorTick: number,
  targetTrackId: string | null,
  tracks: readonly ArrangementLaneTrack[],
  idPrefix: string,
): PastePlan {
  const items: PastePlanItem[] = [];
  const skipped: string[] = [];
  const single = clipboard.clips.length === 1;

  clipboard.clips.forEach((clip, index) => {
    const trackId =
      single && targetTrackId !== null ? targetTrackId : clip.trackId;
    const track = tracks.find((candidate) => candidate.id === trackId);

    if (track === undefined) {
      skipped.push(`Track for ${clip.name} is not available`);
      return;
    }

    if (single && !isClipCompatibleWithTrack(clip, track)) {
      skipped.push(
        clip.type === "midi"
          ? "MIDI clips can only be pasted on MIDI tracks"
          : "Audio clips can only be pasted on audio tracks",
      );
      return;
    }

    const id = `${idPrefix}-${String(index)}`;
    const startTick = Math.max(
      0,
      Math.round(anchorTick + (clip.startTick - clipboard.anchorTick)),
    );

    items.push({
      id,
      trackId,
      clip: createInputFor(clip, id, trackId, startTick),
    });
  });

  return { items, skipped };
}
