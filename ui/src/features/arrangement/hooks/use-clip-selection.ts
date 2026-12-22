import { useCallback, useEffect, useMemo, useState } from "react";

import type { ControlArrangementClip } from "../../../api/client";

export interface ClipSelectionModel {
  readonly selectedIds: readonly string[];
  readonly selectOnly: (clipId: string) => void;
  readonly toggle: (clipId: string) => void;
  readonly set: (clipIds: readonly string[]) => void;
  readonly addMany: (clipIds: readonly string[]) => void;
  readonly clear: () => void;
}

export function useClipSelection(
  clips: readonly ControlArrangementClip[],
): ClipSelectionModel {
  const [selectedIds, setSelectedIds] = useState<readonly string[]>([]);

  useEffect(() => {
    setSelectedIds((current) => {
      if (current.length === 0) return current;

      const existing = new Set(clips.map((clip) => clip.id));
      const next = current.filter((id) => existing.has(id));

      return next.length === current.length ? current : next;
    });
  }, [clips]);

  const selectOnly = useCallback((clipId: string): void => {
    setSelectedIds((current) =>
      current.length === 1 && current[0] === clipId ? current : [clipId],
    );
  }, []);

  const toggle = useCallback((clipId: string): void => {
    setSelectedIds((current) =>
      current.includes(clipId)
        ? current.filter((id) => id !== clipId)
        : [...current, clipId],
    );
  }, []);

  const set = useCallback((clipIds: readonly string[]): void => {
    setSelectedIds((current) => {
      if (
        current.length === clipIds.length &&
        current.every((id, index) => id === clipIds[index])
      )
        return current;

      return [...clipIds];
    });
  }, []);

  const addMany = useCallback((clipIds: readonly string[]): void => {
    setSelectedIds((current) => {
      const merged = [...current];
      let changed = false;

      for (const id of clipIds) {
        if (merged.includes(id)) continue;

        merged.push(id);
        changed = true;
      }

      return changed ? merged : current;
    });
  }, []);

  const clear = useCallback((): void => {
    setSelectedIds((current) => (current.length === 0 ? current : []));
  }, []);

  return useMemo(
    () => ({ selectedIds, selectOnly, toggle, set, addMany, clear }),
    [addMany, clear, selectOnly, selectedIds, set, toggle],
  );
}
