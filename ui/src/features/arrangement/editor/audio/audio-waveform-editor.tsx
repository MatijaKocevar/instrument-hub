import { useEffect } from "react";
import type { ReactElement } from "react";

import type { ArrangementClipPatch } from "../../../../api/arrangement";
import type {
  ControlArrangementAudioAsset,
  ControlArrangementAudioClip,
  ControlTransport,
  ControlWaveformPeak,
} from "../../../../api/client";
import type { TimeSignature } from "../../utils/timeline-model";
import { AudioEditorBanners } from "./components/audio-editor-banners";
import { AudioEditorHeader } from "./components/audio-editor-header";
import { AudioEditorToolbar } from "./components/audio-editor-toolbar";
import { AudioWaveformWorkspace } from "./components/audio-waveform-workspace";
import { useAudioEditorController } from "./hooks/use-audio-editor-controller";

interface AudioWaveformEditorProps {
  readonly clip: ControlArrangementAudioClip;
  readonly trackName: string;
  readonly asset: ControlArrangementAudioAsset | undefined;
  readonly peaks: readonly ControlWaveformPeak[] | undefined;
  readonly peakError: string;
  readonly ppq: number;
  readonly timeSignature: TimeSignature;
  readonly snapEnabled: boolean;
  readonly snapTicks: number;
  readonly transport: ControlTransport | null;
  readonly editingLocked: boolean;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  readonly onUpdateClip: (
    clipId: string,
    patch: ArrangementClipPatch,
  ) => Promise<boolean>;
  readonly onLoadPeaks: (assetId: string, force?: boolean) => void;
  readonly onSplitAtPlayhead: () => void;
  readonly onDuplicate: () => void;
  readonly onDelete: () => void;
  readonly onUndo: () => void;
  readonly onRedo: () => void;
  readonly onSeek: (absoluteTick: number) => void;
  readonly onBlockedEdit?: ((message?: string) => void) | undefined;
  readonly onClose: () => void;
}

export function AudioWaveformEditor({
  clip,
  trackName,
  asset,
  peaks,
  peakError,
  ppq,
  timeSignature,
  snapEnabled,
  snapTicks,
  transport,
  editingLocked,
  canUndo,
  canRedo,
  onUpdateClip,
  onLoadPeaks,
  onSplitAtPlayhead,
  onDuplicate,
  onDelete,
  onUndo,
  onRedo,
  onSeek,
  onBlockedEdit,
  onClose,
}: AudioWaveformEditorProps): ReactElement {
  const controller = useAudioEditorController({
    clip,
    asset,
    peaks,
    peakError,
    ppq,
    snapEnabled,
    snapTicks,
    editingLocked,
    canUndo,
    canRedo,
    onUpdateClip,
    onBlockedEdit,
    onDelete,
    onUndo,
    onRedo,
    onClose,
  });
  const { displayClip, viewport, drag, sanitized, waveState, focus } =
    controller;

  useEffect(() => {
    if (
      peaks === undefined &&
      peakError.length === 0 &&
      asset !== undefined &&
      asset.error.length === 0 &&
      asset.decodeStatus === "ready"
    )
      onLoadPeaks(clip.assetId);
  }, [asset, clip.assetId, onLoadPeaks, peakError, peaks]);

  return (
    <section
      ref={focus.rootRef}
      className="[--aw-gutter-width:58px] [--aw-ruler-height:24px] flex flex-none flex-col h-[clamp(330px,_46vh,_480px)] min-w-[0] min-h-[290px] overflow-hidden [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] [background:#202020] shadow-[var(--ih-shadow)] [&:focus-visible]:[outline:1px_solid_var(--ih-accent)] [&:focus-visible]:-outline-offset-[1px] max-[900px]:[--aw-gutter-width:46px] max-[900px]:h-[clamp(300px,_52vh,_430px)] max-[900px]:min-h-[280px] audio-waveform-editor"
      data-testid="audio-waveform-editor"
      data-clip-id={clip.id}
      data-asset-id={clip.assetId}
      data-clip-name={displayClip.name}
      data-editing-locked={editingLocked ? "true" : "false"}
      data-drag-mode={drag.dragMode ?? ""}
      data-draft-preview={controller.draftPreview ? "true" : "false"}
      data-gain-preview={controller.gainPreview !== null ? "true" : "false"}
      data-pixels-per-quarter={viewport.zoom}
      data-scroll-left={Math.round(viewport.scrollLeft)}
      data-content-width={Math.round(viewport.contentWidth)}
      data-clip-start-tick={displayClip.startTick}
      data-clip-length-ticks={displayClip.lengthTicks}
      data-length-ticks={displayClip.lengthTicks}
      data-source-offset-samples={displayClip.sourceOffsetSamples}
      data-length-samples={displayClip.lengthSamples}
      data-gain-db={displayClip.gainDb}
      data-fade-in-ticks={displayClip.fadeInTicks}
      data-fade-out-ticks={displayClip.fadeOutTicks}
      data-muted={displayClip.muted ? "true" : "false"}
      data-channels={asset?.channels ?? ""}
      data-peak-state={sanitized.state}
      data-waveform-state={waveState.kind}
      data-peak-count={sanitized.peaks.length}
      data-peak-error={peakError}
      data-error={controller.error ?? ""}
      data-snap-ticks={snapTicks}
      data-can-undo={canUndo ? "true" : "false"}
      data-can-redo={canRedo ? "true" : "false"}
      tabIndex={0}
      role="region"
      aria-label="Audio waveform editor"
      onPointerDownCapture={focus.onPointerDownCapture}
      onKeyDown={controller.onRootKeyDown}
    >
      <AudioEditorHeader
        clip={displayClip}
        trackName={trackName}
        channels={asset?.channels}
        ppq={ppq}
        snapEnabled={snapEnabled}
        snapTicks={snapTicks}
        onClose={onClose}
      />

      <AudioEditorToolbar
        clip={displayClip}
        savedClip={clip}
        ppq={ppq}
        channels={asset?.channels}
        editingLocked={editingLocked}
        canUndo={canUndo}
        canRedo={canRedo}
        gainPreview={controller.gainPreview}
        viewport={viewport}
        onPreviewGain={controller.setGainPreview}
        onCommitGain={controller.commitGain}
        onToggleMute={() => {
          void controller.toggleMute();
        }}
        onCommitFades={controller.commitFades}
        onSplit={onSplitAtPlayhead}
        onDuplicate={onDuplicate}
        onDelete={onDelete}
        onUndo={onUndo}
        onRedo={onRedo}
        onError={(message) => {
          controller.setError(message);
        }}
      />

      <AudioEditorBanners
        editingLocked={editingLocked}
        error={controller.error}
        onDismissError={controller.clearError}
      />

      <AudioWaveformWorkspace
        clip={displayClip}
        asset={asset}
        sanitized={sanitized}
        waveState={waveState}
        viewport={viewport}
        drag={drag}
        ppq={ppq}
        timeSignature={timeSignature}
        snapEnabled={snapEnabled}
        snapTicks={snapTicks}
        transport={transport}
        onSeek={onSeek}
        onRetryPeaks={() => {
          onLoadPeaks(clip.assetId, true);
        }}
      />
    </section>
  );
}
