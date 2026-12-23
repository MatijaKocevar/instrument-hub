import { useCallback, useEffect, useState } from "react";
import type { MouseEvent as ReactMouseEvent } from "react";

import type { ArrangementClipPatch } from "../../../api/arrangement";
import type {
  ControlArrangementClip,
  ControlTransport,
} from "../../../api/client";
import type { ClipContextMenuState } from "../types/editing-types";
import type { ArrangementEditingController } from "./use-arrangement-editing";

interface UseArrangementClipCommandsOptions {
  readonly clips: readonly ControlArrangementClip[];
  readonly ppq: number;
  readonly pixelsPerQuarter: number;
  readonly transport: ControlTransport | null;
  readonly editing: ArrangementEditingController;
  readonly onUpdateClip: (
    clipId: string,
    patch: ArrangementClipPatch,
  ) => Promise<boolean>;
  readonly onDeleteClips: (clipIds: readonly string[]) => Promise<boolean>;
  readonly onSplitClip: (clipId: string, splitTick: number) => Promise<boolean>;
  readonly onDuplicateClip: (clipId: string) => Promise<boolean>;
}

export interface ArrangementClipCommands {
  readonly menu: ClipContextMenuState | null;
  readonly menuClip: ControlArrangementClip | null;
  readonly onClipContextMenu: (
    event: ReactMouseEvent<HTMLElement>,
    clip: ControlArrangementClip,
  ) => void;
  readonly onLaneContextMenu: (
    event: ReactMouseEvent<HTMLElement>,
    track: { readonly id: string },
  ) => void;
  readonly closeMenu: () => void;
  readonly deleteSelected: () => void;
  readonly duplicateSelected: () => void;
  readonly splitSelected: () => void;
  readonly copySelected: () => void;
  readonly pasteAtPlayhead: () => void;
  readonly pasteHere: (tick: number, trackId: string) => void;
  readonly toggleMuteForClip: (clipId: string) => void;
  readonly cancelInteraction: () => boolean;
}

export function useArrangementClipCommands({
  clips,
  ppq,
  pixelsPerQuarter,
  transport,
  editing,
  onUpdateClip,
  onDeleteClips,
  onSplitClip,
  onDuplicateClip,
}: UseArrangementClipCommandsOptions): ArrangementClipCommands {
  const { selection, clipboard, guardEdit, showNotice } = editing;
  const [menu, setMenu] = useState<ClipContextMenuState | null>(null);
  const closeMenu = useCallback((): void => {
    setMenu(null);
  }, []);

  useEffect(() => {
    if (menu === null) return undefined;

    const onPointerDown = (event: PointerEvent): void => {
      const target = event.target;

      if (
        target instanceof Element &&
        target.closest('[data-testid="clip-context-menu"]') !== null
      )
        return;

      setMenu(null);
    };

    window.addEventListener("pointerdown", onPointerDown, true);

    return () => {
      window.removeEventListener("pointerdown", onPointerDown, true);
    };
  }, [menu]);

  const contentTick = useCallback(
    (event: {
      readonly clientX: number;
      readonly currentTarget: Element;
    }): number => {
      const content = event.currentTarget.closest(
        '[data-testid="arrangement-timeline-content"]',
      );

      if (!(content instanceof HTMLElement)) return 0;

      const rect = content.getBoundingClientRect();
      const px = Math.max(0, event.clientX - rect.left);

      return Math.round((px / pixelsPerQuarter) * ppq);
    },
    [pixelsPerQuarter, ppq],
  );
  const onClipContextMenu = useCallback(
    (
      event: ReactMouseEvent<HTMLElement>,
      clip: ControlArrangementClip,
    ): void => {
      event.preventDefault();
      event.stopPropagation();

      if (!selection.selectedIds.includes(clip.id))
        selection.selectOnly(clip.id);

      setMenu({
        x: event.clientX,
        y: event.clientY,
        clipId: clip.id,
        trackId: clip.trackId,
        tick: contentTick(event),
      });
    },
    [contentTick, selection],
  );
  const onLaneContextMenu = useCallback(
    (
      event: ReactMouseEvent<HTMLElement>,
      track: { readonly id: string },
    ): void => {
      event.preventDefault();
      event.stopPropagation();
      setMenu({
        x: event.clientX,
        y: event.clientY,
        clipId: null,
        trackId: track.id,
        tick: contentTick(event),
      });
    },
    [contentTick],
  );

  const deleteSelected = useCallback((): void => {
    if (guardEdit() || selection.selectedIds.length === 0) return;

    const ids = [...selection.selectedIds];

    void onDeleteClips(ids).then((deleted) => {
      if (deleted)
        showNotice(
          "info",
          `Deleted ${String(ids.length)} clip${ids.length === 1 ? "" : "s"}`,
        );
    });
  }, [guardEdit, onDeleteClips, selection.selectedIds, showNotice]);

  const duplicateSelected = useCallback((): void => {
    if (guardEdit()) return;

    const ids = [...selection.selectedIds];

    if (ids.length === 0) {
      showNotice("error", "Select a clip to duplicate");
      return;
    }

    void Promise.all(ids.map((id) => onDuplicateClip(id))).then((results) => {
      const count = results.filter(Boolean).length;

      if (count > 0)
        showNotice(
          "info",
          `Duplicated ${String(count)} clip${count === 1 ? "" : "s"}`,
        );
    });
  }, [guardEdit, onDuplicateClip, selection.selectedIds, showNotice]);

  const splitSelected = useCallback((): void => {
    if (guardEdit()) return;

    const ids = [...selection.selectedIds];

    if (ids.length === 0) {
      showNotice("error", "Select a clip to split");
      return;
    }

    const tick = Math.round((transport?.ppq ?? 0) * ppq);
    const targets = clips.filter(
      (clip) =>
        ids.includes(clip.id) &&
        tick > clip.startTick &&
        tick < clip.startTick + clip.lengthTicks,
    );

    if (targets.length === 0) {
      showNotice(
        "error",
        "Move the playhead inside the selected clip to split it",
      );
      return;
    }

    void Promise.all(targets.map((clip) => onSplitClip(clip.id, tick))).then(
      (results) => {
        const count = results.filter(Boolean).length;

        if (count > 0)
          showNotice(
            "info",
            `Split ${String(count)} clip${count === 1 ? "" : "s"} at playhead`,
          );
      },
    );
  }, [
    clips,
    guardEdit,
    onSplitClip,
    ppq,
    selection.selectedIds,
    showNotice,
    transport,
  ]);

  const pasteAtPlayhead = useCallback((): void => {
    void clipboard.pasteAt();
  }, [clipboard]);
  const pasteHere = useCallback(
    (tick: number, trackId: string): void => {
      void clipboard.pasteAt({ tick, trackId });
    },
    [clipboard],
  );

  const toggleMuteForClip = useCallback(
    (clipId: string): void => {
      if (guardEdit()) return;

      const target = clips.find((clip) => clip.id === clipId);

      if (target === undefined) return;

      const next = !target.muted;
      const ids =
        selection.selectedIds.includes(clipId) &&
        selection.selectedIds.length > 1
          ? [...selection.selectedIds]
          : [clipId];

      for (const id of ids) void onUpdateClip(id, { muted: next });
    },
    [clips, guardEdit, onUpdateClip, selection.selectedIds],
  );

  const cancelInteraction = useCallback((): boolean => {
    if (editing.drag.cancel()) return true;

    if (menu !== null) {
      setMenu(null);
      return true;
    }

    return false;
  }, [editing.drag, menu]);

  const menuClip =
    menu?.clipId === null || menu?.clipId === undefined
      ? null
      : (clips.find((clip) => clip.id === menu.clipId) ?? null);

  return {
    menu,
    menuClip,
    onClipContextMenu,
    onLaneContextMenu,
    closeMenu,
    deleteSelected,
    duplicateSelected,
    splitSelected,
    copySelected: clipboard.copySelected,
    pasteAtPlayhead,
    pasteHere,
    toggleMuteForClip,
    cancelInteraction,
  };
}
