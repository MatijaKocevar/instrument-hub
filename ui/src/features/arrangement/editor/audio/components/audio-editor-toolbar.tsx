import type { ReactElement } from "react";

import type { ControlArrangementAudioClip } from "../../../../../api/client";
import { AudioEditTools } from "./audio-edit-tools";
import { AudioFadeTools } from "./audio-fade-tools";
import { AudioGainTools } from "./audio-gain-tools";
import { AudioZoomTools } from "./audio-zoom-tools";
import type { AudioEditorViewport } from "../hooks/use-audio-editor-viewport";

interface AudioEditorToolbarProps {
  readonly clip: ControlArrangementAudioClip;
  readonly savedClip: ControlArrangementAudioClip;
  readonly ppq: number;
  readonly channels: number | undefined;
  readonly editingLocked: boolean;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  readonly gainPreview: number | null;
  readonly viewport: AudioEditorViewport;
  readonly onPreviewGain: (value: number | null) => void;
  readonly onCommitGain: (value: number) => Promise<boolean>;
  readonly onToggleMute: () => void;
  readonly onCommitFades: (
    fadeInTicks: number,
    fadeOutTicks: number,
  ) => Promise<boolean>;
  readonly onSplit: () => void;
  readonly onDuplicate: () => void;
  readonly onDelete: () => void;
  readonly onUndo: () => void;
  readonly onRedo: () => void;
  readonly onError: (message: string) => void;
}

export function AudioEditorToolbar({
  clip,
  savedClip,
  ppq,
  channels,
  editingLocked,
  canUndo,
  canRedo,
  gainPreview,
  viewport,
  onPreviewGain,
  onCommitGain,
  onToggleMute,
  onCommitFades,
  onSplit,
  onDuplicate,
  onDelete,
  onUndo,
  onRedo,
  onError,
}: AudioEditorToolbarProps): ReactElement {
  return (
    <div
      className="flex min-h-[26px] flex-none flex-wrap items-center gap-x-[6px] gap-y-[2px] border-b border-[var(--ab-line)] bg-[var(--ab-stage)] px-[6px] py-[2px] audio-waveform-editor__toolbar"
      data-testid="audio-editor-toolbar"
      data-gain-preview={gainPreview !== null ? "true" : "false"}
      role="toolbar"
      aria-label="Audio waveform tools"
    >
      <AudioEditTools
        editingLocked={editingLocked}
        canUndo={canUndo}
        canRedo={canRedo}
        onSplit={onSplit}
        onDuplicate={onDuplicate}
        onDelete={onDelete}
        onUndo={onUndo}
        onRedo={onRedo}
      />
      <AudioGainTools
        clipId={clip.id}
        gainDb={clip.gainDb}
        savedGainDb={savedClip.gainDb}
        muted={clip.muted}
        editingLocked={editingLocked}
        onPreviewGain={onPreviewGain}
        onCommitGain={onCommitGain}
        onToggleMute={onToggleMute}
        onError={onError}
      />
      <AudioFadeTools
        clip={clip}
        ppq={ppq}
        editingLocked={editingLocked}
        onError={onError}
        onCommitFades={onCommitFades}
      />
      <AudioZoomTools
        zoom={viewport.zoom}
        ppq={ppq}
        channels={channels}
        canZoomIn={viewport.canZoomIn}
        canZoomOut={viewport.canZoomOut}
        onZoomIn={viewport.zoomIn}
        onZoomOut={viewport.zoomOut}
        onZoomFit={viewport.fitToWidth}
      />
    </div>
  );
}
