import { useCallback, useRef, useState } from "react";

import type { ArrangementClipCreateInput } from "../../../api/arrangement";
import type {
  ControlArrangementClip,
  ControlTransport,
} from "../../../api/client";
import type { ArrangementLaneTrack } from "../types/arrangement-types";
import {
  createClipClipboard,
  planPaste,
  type ClipClipboardState,
} from "../utils/clip-clipboard";
import { snapTickToGrid } from "../utils/snap";
import type { ClipSelectionModel } from "./use-clip-selection";

interface UseClipClipboardOptions {
  readonly clips: readonly ControlArrangementClip[];
  readonly tracks: readonly ArrangementLaneTrack[];
  readonly selectedIds: readonly string[];
  readonly selection: ClipSelectionModel;
  readonly ppq: number;
  readonly transport: ControlTransport | null;
  readonly snapEnabled: boolean;
  readonly snapTicks: number;
  readonly editingLocked: boolean;
  readonly onCreateClip: (clip: ArrangementClipCreateInput) => Promise<boolean>;
  readonly onNotice: (kind: "error" | "info", text: string) => void;
}

export interface ClipClipboardController {
  readonly clipboard: ClipClipboardState | null;
  readonly copySelected: () => void;
  readonly pasteAt: (options?: {
    tick?: number;
    trackId?: string;
  }) => Promise<boolean>;
}

export function useClipClipboard(
  options: UseClipClipboardOptions,
): ClipClipboardController {
  const latest = useRef(options);
  const [clipboard, setClipboard] = useState<ClipClipboardState | null>(null);
  const pasteSequence = useRef(0);

  latest.current = options;

  const copySelected = useCallback((): void => {
    const current = latest.current;
    const selected = current.clips.filter((clip) =>
      current.selectedIds.includes(clip.id),
    );

    if (selected.length === 0) {
      current.onNotice("error", "Select a clip to copy");
      return;
    }

    const next = createClipClipboard(selected);

    if (next === null) return;

    setClipboard(next);
    current.onNotice(
      "info",
      `Copied ${String(selected.length)} clip${selected.length === 1 ? "" : "s"} to clipboard`,
    );
  }, []);

  const pasteAt = useCallback(
    async (pasteOptions?: {
      tick?: number;
      trackId?: string;
    }): Promise<boolean> => {
      const current = latest.current;

      if (current.editingLocked) {
        current.onNotice(
          "error",
          "Editing is locked while recording — stop recording first",
        );
        return false;
      }

      if (clipboard === null) {
        current.onNotice("error", "Clipboard is empty — copy a clip first");
        return false;
      }

      const playheadTick = Math.round(
        (current.transport?.ppq ?? 0) * current.ppq,
      );
      const rawAnchor = pasteOptions?.tick ?? playheadTick;
      const anchorTick = snapTickToGrid(
        rawAnchor,
        current.snapTicks,
        current.snapEnabled,
      );
      const idPrefix = `clip-paste-${Date.now().toString(36)}-${String(++pasteSequence.current)}`;
      const plan = planPaste(
        clipboard,
        anchorTick,
        pasteOptions?.trackId ?? null,
        current.tracks,
        idPrefix,
      );

      if (plan.items.length === 0) {
        current.onNotice(
          "error",
          plan.skipped[0] ?? "Nothing can be pasted on this lane",
        );
        return false;
      }

      if (plan.skipped.length > 0)
        current.onNotice("error", plan.skipped[0] ?? "Some clips were skipped");

      const results = await Promise.all(
        plan.items.map((item) => current.onCreateClip(item.clip)),
      );
      const pastedIds = plan.items
        .filter((_item, index) => results[index] === true)
        .map((item) => item.id);

      if (pastedIds.length > 0) {
        current.selection.set(pastedIds);
        current.onNotice(
          "info",
          `Pasted ${String(pastedIds.length)} clip${pastedIds.length === 1 ? "" : "s"}`,
        );
      }

      return pastedIds.length > 0;
    },
    [clipboard],
  );

  return { clipboard, copySelected, pasteAt };
}
