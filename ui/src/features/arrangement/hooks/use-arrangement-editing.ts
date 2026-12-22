import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import type {
  ArrangementClipCreateInput,
  ArrangementClipPatch,
} from "../../../api/arrangement";
import type {
  ControlArrangementAudioAsset,
  ControlArrangementAudioClip,
  ControlArrangementClip,
  ControlTransport,
} from "../../../api/client";
import type { ArrangementLaneTrack } from "../types/arrangement-types";
import type { EditNotice } from "../types/editing-types";
import {
  useClipClipboard,
  type ClipClipboardController,
} from "./use-clip-clipboard";
import { useClipDrag, type ClipDragController } from "./use-clip-drag";
import {
  useClipSelection,
  type ClipSelectionModel,
} from "./use-clip-selection";
import { useLaneMarquee, type LaneMarqueeController } from "./use-lane-marquee";

export interface ArrangementEditingController {
  readonly notice: EditNotice | null;
  readonly dismissNotice: () => void;
  readonly showNotice: (kind: EditNotice["kind"], text: string) => void;
  readonly editingLocked: boolean;
  readonly selection: ClipSelectionModel;
  readonly selectedIds: readonly string[];
  readonly selectedClips: readonly ControlArrangementClip[];
  readonly drag: ClipDragController;
  readonly marquee: LaneMarqueeController;
  readonly clipboard: ClipClipboardController;
  readonly assetLengthFor: (clip: ControlArrangementAudioClip) => number | null;
  readonly guardEdit: () => boolean;
  readonly handleBlockedEdit: (message?: string) => void;
}

interface UseArrangementEditingOptions {
  readonly clips: readonly ControlArrangementClip[];
  readonly tracks: readonly ArrangementLaneTrack[];
  readonly audioAssets: readonly ControlArrangementAudioAsset[];
  readonly ppq: number;
  readonly pixelsPerQuarter: number;
  readonly transport: ControlTransport | null;
  readonly snapEnabled: boolean;
  readonly snapTicks: number;
  readonly editingLocked: boolean;
  readonly onUpdateClip: (
    clipId: string,
    patch: ArrangementClipPatch,
  ) => Promise<boolean>;
  readonly onMoveClip: (
    clipId: string,
    move: { startTick?: number; trackId?: string },
  ) => Promise<boolean>;
  readonly onCreateClip: (clip: ArrangementClipCreateInput) => Promise<boolean>;
}

export function useArrangementEditing({
  clips,
  tracks,
  audioAssets,
  ppq,
  pixelsPerQuarter,
  transport,
  snapEnabled,
  snapTicks,
  editingLocked,
  onUpdateClip,
  onMoveClip,
  onCreateClip,
}: UseArrangementEditingOptions): ArrangementEditingController {
  const [notice, setNotice] = useState<EditNotice | null>(null);
  const noticeSeq = useRef(0);
  const showNotice = useCallback(
    (kind: EditNotice["kind"], text: string): void => {
      noticeSeq.current += 1;
      setNotice({ id: noticeSeq.current, kind, text });
    },
    [],
  );
  const dismissNotice = useCallback((): void => {
    setNotice(null);
  }, []);

  useEffect(() => {
    if (notice === null) return undefined;

    const timer = window.setTimeout(() => {
      setNotice((current) =>
        current !== null && current.id === notice.id ? null : current,
      );
    }, 5000);

    return () => {
      window.clearTimeout(timer);
    };
  }, [notice]);

  const selection = useClipSelection(clips);
  const guardEdit = useCallback((): boolean => {
    if (!editingLocked) return false;

    showNotice(
      "error",
      "Stop recording before editing clips — timeline editing is locked.",
    );
    return true;
  }, [editingLocked, showNotice]);
  const handleBlockedEdit = useCallback(
    (message?: string): void => {
      showNotice(
        "error",
        message ??
          "Stop recording before editing clips — timeline editing is locked.",
      );
    },
    [showNotice],
  );
  const assetLengths = useMemo(
    () => new Map(audioAssets.map((asset) => [asset.id, asset.lengthSamples])),
    [audioAssets],
  );
  const assetLengthFor = useCallback(
    (clip: ControlArrangementAudioClip): number | null => {
      const length = assetLengths.get(clip.assetId);

      return length !== undefined && length > 0 ? length : null;
    },
    [assetLengths],
  );
  const drag = useClipDrag({
    ppq,
    pixelsPerQuarter,
    snapEnabled,
    snapTicks,
    tracks,
    clips,
    selectedIds: selection.selectedIds,
    editingLocked,
    selection,
    assetLengthFor,
    onUpdateClip,
    onMoveClip,
    onBlockedEdit: handleBlockedEdit,
  });
  const marquee = useLaneMarquee({
    ppq,
    pixelsPerQuarter,
    tracks,
    clips,
    selection,
  });
  const clipboard = useClipClipboard({
    clips,
    tracks,
    selectedIds: selection.selectedIds,
    selection,
    ppq,
    transport,
    snapEnabled,
    snapTicks,
    editingLocked,
    onCreateClip,
    onNotice: showNotice,
  });
  const selectedClips = useMemo(() => {
    const byId = new Map(clips.map((clip) => [clip.id, clip]));

    return selection.selectedIds
      .map((id) => byId.get(id))
      .filter((clip): clip is ControlArrangementClip => clip !== undefined);
  }, [clips, selection.selectedIds]);

  return {
    notice,
    dismissNotice,
    showNotice,
    editingLocked,
    selection,
    selectedIds: selection.selectedIds,
    selectedClips,
    drag,
    marquee,
    clipboard,
    assetLengthFor,
    guardEdit,
    handleBlockedEdit,
  };
}
