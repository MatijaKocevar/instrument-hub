import type { ReactElement } from "react";

import type { ArrangementClipPatch } from "../../../api/arrangement";
import type { ControlArrangementAudioClip } from "../../../api/client";
import { AudioFadeInspectorFields } from "./audio-fade-inspector-fields";
import { AudioGainInspectorField } from "./audio-gain-inspector-field";
import { AudioTrimInspectorFields } from "./audio-trim-inspector-fields";
import { channelLabel } from "../utils/audio-waveform";
import { secondsForTicks } from "../utils/audio-trim-fields";
import type { TimeSignature } from "../utils/timeline-model";
import { useSyncedDraft } from "../hooks/use-synced-draft";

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
      className="flex flex-col gap-[6px] min-w-[0] clip-inspector__fields pt-[7px] [border-top:1px_solid_var(--ih-border)] clip-inspector__fields--type"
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
        className="m-[0] text-[var(--ih-dim)] [font-family:var(--ih-mono)] text-[9px] leading-[1.35] [overflow-wrap:anywhere] clip-inspector__meta"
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
        className="m-[0] text-[var(--ih-dim)] [font-family:var(--ih-mono)] text-[9px] leading-[1.35] [overflow-wrap:anywhere] clip-inspector__meta"
        data-testid="clip-inspector-audio-fade-sec"
      >
        Fade in{" "}
        {secondsForTicks(clip.fadeInTicks, clip.recordedBpm, ppq).toFixed(3)} s
        · fade out{" "}
        {secondsForTicks(clip.fadeOutTicks, clip.recordedBpm, ppq).toFixed(3)} s
      </p>

      {error.length > 0 ? (
        <p
          className="m-[0] p-[4px_6px] [border:1px_solid_rgb(217_97_97_/_55%)] rounded-[4px] [background:var(--ih-danger-soft)] text-[var(--ih-danger-text)] text-[10px] leading-[1.35] clip-inspector__error"
          role="alert"
          data-testid="clip-inspector-audio-error"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
