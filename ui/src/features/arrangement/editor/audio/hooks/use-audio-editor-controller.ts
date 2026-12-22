import { useCallback, useMemo, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";

import type { ArrangementClipPatch } from "../../../../../api/arrangement";
import type {
  ControlArrangementAudioAsset,
  ControlArrangementAudioClip,
  ControlWaveformPeak,
} from "../../../../../api/client";
import { gainPatchResultFor } from "../../../utils/audio-trim-fields";
import {
  sanitizePeaks,
  type PeakSanitization,
} from "../../../utils/audio-waveform";
import { fadesPatchFor } from "../../../utils/clip-fields";
import {
  resolveAudioWaveState,
  type AudioWaveState,
} from "../utils/audio-wave-state";
import { useAudioEditorDrag } from "./use-audio-editor-drag";
import type { AudioEditorDragController } from "./use-audio-editor-drag";
import { useAudioEditorFocus } from "./use-audio-editor-focus";
import type { AudioEditorFocus } from "./use-audio-editor-focus";
import { useAudioEditorKeys } from "./use-audio-editor-keys";
import { useAudioEditorViewport } from "./use-audio-editor-viewport";
import type { AudioEditorViewport } from "./use-audio-editor-viewport";

export const AUDIO_EDITOR_LOCK_MESSAGE =
  "Stop recording before editing audio clips — the waveform editor is locked.";

export interface AudioEditorControllerOptions {
  readonly clip: ControlArrangementAudioClip;
  readonly asset: ControlArrangementAudioAsset | undefined;
  readonly peaks: readonly ControlWaveformPeak[] | undefined;
  readonly peakError: string;
  readonly ppq: number;
  readonly snapEnabled: boolean;
  readonly snapTicks: number;
  readonly editingLocked: boolean;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  readonly onUpdateClip: (
    clipId: string,
    patch: ArrangementClipPatch,
  ) => Promise<boolean>;
  readonly onBlockedEdit?: ((message?: string) => void) | undefined;
  readonly onDelete: () => void;
  readonly onUndo: () => void;
  readonly onRedo: () => void;
  readonly onClose: () => void;
}

export interface AudioEditorController {
  readonly focus: AudioEditorFocus;
  readonly viewport: AudioEditorViewport;
  readonly drag: AudioEditorDragController;
  readonly sanitized: PeakSanitization;
  readonly waveState: AudioWaveState;
  readonly error: string | null;
  readonly clearError: () => void;
  readonly setError: (message: string | null) => void;
  readonly guardEdit: () => boolean;
  readonly commitPatch: (patch: ArrangementClipPatch) => Promise<boolean>;
  readonly commitGain: (gainDb: number) => Promise<boolean>;
  readonly commitFades: (
    fadeInTicks: number,
    fadeOutTicks: number,
  ) => Promise<boolean>;
  readonly toggleMute: () => Promise<boolean>;
  readonly gainPreview: number | null;
  readonly setGainPreview: (value: number | null) => void;
  readonly displayClip: ControlArrangementAudioClip;
  readonly draftPreview: boolean;
  readonly onRootKeyDown: (event: ReactKeyboardEvent<HTMLElement>) => void;
}

export function useAudioEditorController(
  options: AudioEditorControllerOptions,
): AudioEditorController {
  const {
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
  } = options;
  const [error, setErrorState] = useState<string | null>(null);
  const [gainPreview, setGainPreview] = useState<number | null>(null);
  const focus = useAudioEditorFocus(clip.id);
  const viewport = useAudioEditorViewport({
    clipId: clip.id,
    lengthTicks: clip.lengthTicks,
    ppq,
  });
  const sanitized = useMemo(() => sanitizePeaks(peaks), [peaks]);
  const waveState = useMemo(
    () => resolveAudioWaveState(asset, peaks, peakError, sanitized),
    [asset, peakError, peaks, sanitized],
  );
  const setError = useCallback((message: string | null): void => {
    setErrorState(message);
  }, []);
  const clearError = useCallback((): void => {
    setErrorState(null);
  }, []);
  const guardEdit = useCallback((): boolean => {
    if (!editingLocked) return true;

    setErrorState(AUDIO_EDITOR_LOCK_MESSAGE);
    onBlockedEdit?.(AUDIO_EDITOR_LOCK_MESSAGE);
    return false;
  }, [editingLocked, onBlockedEdit]);
  const commitPatch = useCallback(
    async (patch: ArrangementClipPatch): Promise<boolean> => {
      if (!guardEdit()) return false;

      setErrorState(null);
      const ok = await onUpdateClip(clip.id, patch);

      if (!ok)
        setErrorState(
          "Could not save audio clip edits — reverted to the last saved clip.",
        );

      return ok;
    },
    [clip.id, guardEdit, onUpdateClip],
  );
  const assetLengthSamples =
    asset !== undefined && asset.lengthSamples > 0 ? asset.lengthSamples : null;
  const drag = useAudioEditorDrag({
    clip,
    assetLengthSamples,
    ppq,
    pixelsPerQuarter: viewport.zoom,
    snapEnabled,
    snapTicks,
    guardEdit,
    onCommitPatch: commitPatch,
  });
  const baseDisplayClip = drag.draftClip ?? clip;
  const displayClip =
    gainPreview !== null
      ? { ...baseDisplayClip, gainDb: gainPreview }
      : baseDisplayClip;
  const draftPreview = drag.draftClip !== null || gainPreview !== null;

  const commitGain = useCallback(
    async (gainDb: number): Promise<boolean> => {
      if (!guardEdit()) return false;

      const result = gainPatchResultFor(clip, gainDb);

      if (result.error !== null) {
        setErrorState(result.error);
        return false;
      }

      if (result.patch === null) {
        setErrorState(null);
        return true;
      }

      return commitPatch(result.patch);
    },
    [clip, commitPatch, guardEdit],
  );

  const commitFades = useCallback(
    async (fadeInTicks: number, fadeOutTicks: number): Promise<boolean> => {
      if (!guardEdit()) return false;

      const result = fadesPatchFor(clip, fadeInTicks, fadeOutTicks);

      if (result.error !== null) {
        setErrorState(result.error);
        return false;
      }

      if (result.patch === null) {
        setErrorState(null);
        return true;
      }

      return commitPatch(result.patch);
    },
    [clip, commitPatch, guardEdit],
  );

  const toggleMute = useCallback((): Promise<boolean> => {
    if (!guardEdit()) return Promise.resolve(false);

    return commitPatch({ muted: !clip.muted });
  }, [clip.muted, commitPatch, guardEdit]);

  const { onRootKeyDown } = useAudioEditorKeys({
    cancelDrag: drag.cancelDrag,
    onClose,
    onDelete,
    onBlockedEdit: (message) => {
      setErrorState(message ?? AUDIO_EDITOR_LOCK_MESSAGE);
      onBlockedEdit?.(message);
    },
    editingLocked,
    canUndo,
    canRedo,
    onUndo,
    onRedo,
  });

  return {
    focus,
    viewport,
    drag,
    sanitized,
    waveState,
    error,
    clearError,
    setError,
    guardEdit,
    commitPatch,
    commitGain,
    commitFades,
    toggleMute,
    gainPreview,
    setGainPreview,
    displayClip,
    draftPreview,
    onRootKeyDown,
  };
}
