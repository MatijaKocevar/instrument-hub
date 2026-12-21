import type { ReactElement } from "react";

import type { ArrangementClipPatch } from "../../api/arrangement";
import type { ControlArrangementAudioClip } from "../../api/client";
import { AudioFadeInspectorFields } from "./AudioFadeInspectorFields";
import { AudioGainInspectorField } from "./AudioGainInspectorField";
import { AudioTrimInspectorFields } from "./AudioTrimInspectorFields";
import { channelLabel } from "./model/audioWaveform";
import { secondsForTicks } from "./model/audioTrimFields";
import type { TimeSignature } from "./timelineModel";
import { useSyncedDraft } from "./useSyncedDraft";

interface AudioInspectorFieldsProps {
  readonly clip: ControlArrangementAudioClip;
  readonly assetLengthSamples: number | null;
  readonly channels: number | undefined;
  readonly ppq: number;
  readonly timeSignature: TimeSignature;
  readonly editingLocked: boolean;
  readonly onUpdateClip: (
    clipId: string,
    patch: ArrangementClipPatch,
  ) => Promise<boolean>;
}

export function AudioInspectorFields({
  clip,
  assetLengthSamples,
  channels,
  ppq,
  timeSignature,
  editingLocked,
  onUpdateClip,
}: AudioInspectorFieldsProps): ReactElement {
  const [error, setError] = useSyncedDraft("", `${clip.id}:audio-error`);
  const durationSeconds =
    clip.lengthSamples / Math.max(1, clip.recordedSampleRate);

  return (
    <div
      className="clip-inspector__fields clip-inspector__fields--type"
      data-testid="clip-inspector-audio"
    >
      <AudioGainInspectorField
        clip={clip}
        editingLocked={editingLocked}
        onError={setError}
        onUpdateClip={onUpdateClip}
      />

      <AudioFadeInspectorFields
        clip={clip}
        ppq={ppq}
        timeSignature={timeSignature}
        editingLocked={editingLocked}
        onError={setError}
        onUpdateClip={onUpdateClip}
      />

      <AudioTrimInspectorFields
        clip={clip}
        assetLengthSamples={assetLengthSamples}
        editingLocked={editingLocked}
        onError={setError}
        onUpdateClip={onUpdateClip}
      />

      <p
        className="clip-inspector__meta"
        data-testid="clip-inspector-audio-meta"
      >
        Source offset {String(clip.sourceOffsetSamples)} ·{" "}
        {String(clip.lengthSamples)} samples @ {String(clip.recordedSampleRate)}{" "}
        Hz · {durationSeconds.toFixed(3)} s
        {assetLengthSamples !== null
          ? ` · asset ${String(assetLengthSamples)} samples`
          : ""}{" "}
        · {channelLabel(channels)}
      </p>
      <p
        className="clip-inspector__meta"
        data-testid="clip-inspector-audio-fade-sec"
      >
        Fade in{" "}
        {secondsForTicks(clip.fadeInTicks, clip.recordedBpm, ppq).toFixed(3)} s
        · fade out{" "}
        {secondsForTicks(clip.fadeOutTicks, clip.recordedBpm, ppq).toFixed(3)} s
      </p>

      {error.length > 0 ? (
        <p
          className="clip-inspector__error"
          role="alert"
          data-testid="clip-inspector-audio-error"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
