import { useCallback, useEffect, useRef, useState } from "react";
import type { MouseEvent as ReactMouseEvent } from "react";

import type {
  ControlArrangementMidiClip,
  ControlArrangementMidiNote,
} from "../../../../../api/client";
import { snapTickToGrid } from "../../../utils/snap";
import type { PianoRollMenuState } from "../components/piano-roll-context-menu";
import { gridContentRect } from "../utils/midi-roll-drag-options";
import { createNote, nextNoteId } from "../utils/midi-roll-edits";
import {
  defaultNoteLength,
  xToTick,
  yToPitch,
} from "../utils/midi-roll-geometry";

interface UseMidiRollContextMenuOptions {
  readonly clip: ControlArrangementMidiClip;
  readonly ppq: number;
  readonly pixelsPerQuarter: number;
  readonly snapEnabled: boolean;
  readonly snapTicks: number;
  readonly notes: readonly ControlArrangementMidiNote[];
  readonly selectedIds: readonly string[];
  readonly setSelectedIds: (ids: readonly string[]) => void;
  readonly guardEdit: (message?: string) => boolean;
  readonly commitNotes: (
    notes: readonly ControlArrangementMidiNote[],
  ) => Promise<boolean>;
  readonly deleteSelected: () => Promise<void>;
  readonly duplicateSelected: (shiftTicks: number) => Promise<void>;
}

export interface MidiRollContextMenuController {
  readonly menu: PianoRollMenuState | null;
  readonly closeMenu: () => void;
  readonly onNoteContextMenu: (
    event: ReactMouseEvent<HTMLElement>,
    note: ControlArrangementMidiNote,
  ) => void;
  readonly onGridContextMenu: (event: ReactMouseEvent<HTMLElement>) => void;
  readonly onDuplicate: () => void;
  readonly onDelete: () => void;
  readonly onAddAt: (tick: number, pitch: number) => void;
}

export function useMidiRollContextMenu(
  options: UseMidiRollContextMenuOptions,
): MidiRollContextMenuController {
  const latest = useRef(options);
  const [menu, setMenu] = useState<PianoRollMenuState | null>(null);

  latest.current = options;

  useEffect(() => {
    setMenu(null);
  }, [options.clip.id]);

  const closeMenu = useCallback((): void => {
    setMenu(null);
  }, []);

  useEffect(() => {
    if (menu === null) return undefined;

    const onPointerDown = (event: PointerEvent): void => {
      if (!(event.target instanceof Element)) return;
      if (
        event.target.closest('[data-testid="piano-roll-context-menu"]') !== null
      )
        return;

      setMenu(null);
    };

    window.addEventListener("pointerdown", onPointerDown, true);

    return () => {
      window.removeEventListener("pointerdown", onPointerDown, true);
    };
  }, [menu]);

  const onNoteContextMenu = useCallback(
    (
      event: ReactMouseEvent<HTMLElement>,
      note: ControlArrangementMidiNote,
    ): void => {
      event.preventDefault();
      event.stopPropagation();
      const current = latest.current;

      if (!current.selectedIds.includes(note.id))
        current.setSelectedIds([note.id]);

      setMenu({
        kind: "note",
        x: event.clientX,
        y: event.clientY,
        noteId: note.id,
      });
    },
    [],
  );

  const onGridContextMenu = useCallback(
    (event: ReactMouseEvent<HTMLElement>): void => {
      const rect = gridContentRect(event.currentTarget);

      if (rect === null) return;

      const current = latest.current;

      event.preventDefault();
      event.stopPropagation();
      const rawTick = xToTick(
        event.clientX - rect.left,
        current.ppq,
        current.pixelsPerQuarter,
      );
      const snapped = current.snapEnabled
        ? snapTickToGrid(rawTick, current.snapTicks, true)
        : Math.round(rawTick);
      const tick = Math.min(
        Math.max(0, snapped),
        Math.max(0, current.clip.lengthTicks - 1),
      );

      setMenu({
        kind: "grid",
        x: event.clientX,
        y: event.clientY,
        tick,
        pitch: yToPitch(event.clientY - rect.top),
      });
    },
    [],
  );

  const onDuplicate = useCallback((): void => {
    const current = latest.current;
    const shift =
      current.snapEnabled && current.snapTicks > 0
        ? current.snapTicks
        : defaultNoteLength(
            current.snapEnabled,
            current.snapTicks,
            current.ppq,
          );

    void current.duplicateSelected(shift);
  }, []);

  const onDelete = useCallback((): void => {
    void latest.current.deleteSelected();
  }, []);

  const onAddAt = useCallback((tick: number, pitch: number): void => {
    const current = latest.current;

    if (!current.guardEdit()) return;

    const note = createNote(
      {
        id: nextNoteId(),
        startTick: tick,
        durationTicks: defaultNoteLength(
          current.snapEnabled,
          current.snapTicks,
          current.ppq,
        ),
        pitch,
        velocity: 100,
        channel: 1,
      },
      current.clip.lengthTicks,
    );

    current.setSelectedIds([note.id]);
    void current.commitNotes([...current.notes, note]);
  }, []);

  return {
    menu,
    closeMenu,
    onNoteContextMenu,
    onGridContextMenu,
    onDuplicate,
    onDelete,
    onAddAt,
  };
}
