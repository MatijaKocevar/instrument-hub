import type { ReactElement } from "react";

import type { ControlArrangementAudioClip } from "../../../../api/client";
import { channelLabel } from "../../model/audioWaveform";
import { snapSyncLabel } from "./audioEditorGeometry";

interface AudioEditorHeaderProps {
  readonly clip: ControlArrangementAudioClip;
  readonly trackName: string;
  readonly channels: number | undefined;
  readonly ppq: number;
  readonly snapEnabled: boolean;
  readonly snapTicks: number;
  readonly onClose: () => void;
}

export function AudioEditorHeader({
  clip,
  trackName,
  channels,
  ppq,
  snapEnabled,
  snapTicks,
  onClose,
}: AudioEditorHeaderProps): ReactElement {
  const durationSeconds =
    clip.lengthSamples / Math.max(1, clip.recordedSampleRate);

  return (
    <header className="audio-waveform-editor__header">
      <div className="audio-waveform-editor__title-row">
        <span className="audio-waveform-editor__badge">Audio waveform</span>
        <strong
          className="audio-waveform-editor__clip-name"
          data-testid="audio-editor-clip-name"
          title={clip.name}
        >
          {clip.name}
        </strong>
        <span
          className="audio-waveform-editor__meta"
          data-testid="audio-editor-meta"
        >
          {trackName} · {channelLabel(channels)} ·{" "}
          {String(clip.recordedSampleRate)} Hz · {durationSeconds.toFixed(3)} s
          {" · "}
          {String(clip.lengthSamples)} samples
        </span>
        <span
          className="audio-waveform-editor__sync"
          data-testid="audio-editor-sync-note"
          title="The waveform editor has independent zoom and horizontal scroll; bars, beats and snap grid follow the timeline"
        >
          Independent zoom/scroll · {snapSyncLabel(snapEnabled, snapTicks, ppq)}{" "}
          · bars aligned
        </span>
        <button
          type="button"
          className="audio-waveform-editor__close"
          data-testid="audio-editor-close"
          aria-label="Close audio waveform editor"
          title="Close waveform editor (Esc)"
          onClick={onClose}
        >
          Close
        </button>
      </div>
    </header>
  );
}
