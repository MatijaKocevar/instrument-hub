import type { ReactElement } from "react";

import type { ControlArrangementAudioClip } from "../../../../../api/client";
import { channelLabel } from "../../../utils/audio-waveform";
import { snapSyncLabel } from "../utils/audio-editor-geometry";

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
    <header className="flex-none p-[6px_10px_4px] [background:linear-gradient(180deg,_#2c2c2c_0%,_#272727_100%)] audio-waveform-editor__header">
      <div className="flex flex-wrap items-center gap-[5px_8px] min-w-[0] audio-waveform-editor__title-row">
        <span className="flex-none p-[1px_6px] [border:1px_solid_rgb(224_160_60_/_55%)] rounded-[999px] [background:var(--ih-accent-soft)] text-[var(--ih-accent-bright)] text-[9px] font-bold tracking-[0.08em] uppercase whitespace-nowrap audio-waveform-editor__badge">
          Audio waveform
        </span>
        <strong
          className="overflow-hidden max-w-[260px] text-[var(--ih-text-bright)] text-[13px] font-semibold text-ellipsis whitespace-nowrap max-[900px]:max-w-[160px] audio-waveform-editor__clip-name"
          data-testid="audio-editor-clip-name"
          title={clip.name}
        >
          {clip.name}
        </strong>
        <span
          className="overflow-hidden text-[var(--ih-muted)] text-[10px] text-ellipsis whitespace-nowrap audio-waveform-editor__meta"
          data-testid="audio-editor-meta"
        >
          {trackName} · {channelLabel(channels)} ·{" "}
          {String(clip.recordedSampleRate)} Hz · {durationSeconds.toFixed(3)} s
          {" · "}
          {String(clip.lengthSamples)} samples
        </span>
        <span
          className="text-[var(--ih-dim)] [font-family:var(--ih-mono)] text-[9px] whitespace-nowrap max-[900px]:hidden audio-waveform-editor__sync"
          data-testid="audio-editor-sync-note"
          title="The waveform editor has independent zoom and horizontal scroll; bars, beats and snap grid follow the timeline"
        >
          Independent zoom/scroll · {snapSyncLabel(snapEnabled, snapTicks, ppq)}{" "}
          · bars aligned
        </span>
        <button
          type="button"
          className="min-h-[24px] ml-[auto] p-[2px_9px] [border:1px_solid_var(--ih-border-strong)] rounded-[4px] [background:var(--ih-panel-raised)] text-[var(--ih-text)] [font:inherit] text-[10px] font-semibold cursor-pointer [&:hover]:[border-color:var(--ih-accent)] [&:hover]:text-[var(--ih-text-bright)] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:outline-offset-[1px] audio-waveform-editor__close"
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
