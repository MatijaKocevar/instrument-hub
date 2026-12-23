import type { ReactElement } from "react";

import type { ControlArrangementAudioClip } from "../../../../../api/client";
import { AB_BUTTON, cx } from "../../../../../ui";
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
    <header className="flex min-h-[24px] flex-none items-center border-b border-[var(--ab-line)] bg-[var(--ab-stage)] px-[6px] py-[2px] audio-waveform-editor__header">
      <div className="flex min-w-[0] flex-1 flex-wrap items-center gap-[4px_6px] audio-waveform-editor__title-row">
        <span className="flex h-[16px] flex-none items-center border border-[var(--ab-line)] bg-[var(--ab-row)] px-[4px] text-[9px] font-bold uppercase tracking-[0.06em] text-[var(--ab-muted)] whitespace-nowrap audio-waveform-editor__badge">
          Audio waveform
        </span>
        <strong
          className="overflow-hidden max-w-[240px] text-[11px] font-bold leading-none text-[var(--ab-text-bright)] text-ellipsis whitespace-nowrap max-[900px]:max-w-[140px] audio-waveform-editor__clip-name"
          data-testid="audio-editor-clip-name"
          title={clip.name}
        >
          {clip.name}
        </strong>
        <span
          className="overflow-hidden text-[10px] text-[var(--ab-muted)] text-ellipsis whitespace-nowrap audio-waveform-editor__meta"
          data-testid="audio-editor-meta"
        >
          {trackName} · {channelLabel(channels)} ·{" "}
          {String(clip.recordedSampleRate)} Hz · {durationSeconds.toFixed(3)} s
          {" · "}
          {String(clip.lengthSamples)} samples
        </span>
        <span
          className="text-[9px] text-[var(--ab-dim)] [font-family:var(--ih-mono)] whitespace-nowrap max-[900px]:hidden audio-waveform-editor__sync"
          data-testid="audio-editor-sync-note"
          title="The waveform editor has independent zoom and horizontal scroll; bars, beats and snap grid follow the timeline"
        >
          Independent zoom/scroll · {snapSyncLabel(snapEnabled, snapTicks, ppq)}{" "}
          · bars aligned
        </span>
        <button
          type="button"
          className={cx(AB_BUTTON, "ml-auto audio-waveform-editor__close")}
          data-testid="audio-editor-close"
          data-help="Close the waveform editor and return to the instrument panel. Shortcut: Esc."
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
