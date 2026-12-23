import type {
  KeyboardEvent,
  PointerEvent as ReactPointerEvent,
  ReactElement,
} from "react";

import type { ControlArrangementMidiNote } from "../../../../../api/client";
import { setNoteVelocity } from "../utils/midi-roll-transforms";
import { tickToX } from "../utils/midi-roll-geometry";

interface PianoRollVelocityLaneProps {
  readonly notes: readonly ControlArrangementMidiNote[];
  readonly selectedIds: readonly string[];
  readonly ppq: number;
  readonly pixelsPerQuarter: number;
  readonly editingLocked: boolean;
  readonly onPointerDown: (
    event: ReactPointerEvent<HTMLElement>,
    note: ControlArrangementMidiNote,
  ) => void;
  readonly onCommitVelocity: (
    notes: readonly ControlArrangementMidiNote[],
  ) => void;
}

export function PianoRollVelocityLane({
  notes,
  selectedIds,
  ppq,
  pixelsPerQuarter,
  editingLocked,
  onPointerDown,
  onCommitVelocity,
}: PianoRollVelocityLaneProps): ReactElement {
  const adjust = (note: ControlArrangementMidiNote, delta: number): void => {
    if (editingLocked) return;

    const next = setNoteVelocity(notes, [note.id], note.velocity + delta);

    if (next !== notes) onCommitVelocity(next);
  };

  const onKeyDown = (
    event: KeyboardEvent<HTMLDivElement>,
    note: ControlArrangementMidiNote,
  ): void => {
    let delta = 0;

    if (event.key === "ArrowUp") delta = event.shiftKey ? 10 : 1;
    else if (event.key === "ArrowDown") delta = event.shiftKey ? -10 : -1;
    else if (event.key === "PageUp") delta = 10;
    else if (event.key === "PageDown") delta = -10;
    else return;

    event.preventDefault();
    event.stopPropagation();
    adjust(note, delta);
  };

  return (
    <div
      className="relative h-[100%] w-[100%] bg-[var(--ab-deep)] [background-image:linear-gradient(_to_top,_rgb(255_255_255_/_5%)_1px,_transparent_1px_)] [background-size:100%_25%] midi-piano-roll__velocity-lane"
      data-testid="piano-roll-velocity-lane"
    >
      {notes.map((note) => {
        const left = tickToX(note.startTick, ppq, pixelsPerQuarter);
        const width = Math.max(
          8,
          Math.min(16, tickToX(note.durationTicks, ppq, pixelsPerQuarter)),
        );
        const selected = selectedIds.includes(note.id);
        const classes = [
          "midi-piano-roll__velocity-bar",
          "absolute top-[0] bottom-[0] flex min-w-[8px] items-end justify-center px-[1px] cursor-ns-resize [touch-action:none] select-none [&:hover]:[background:rgb(255_255_255_/_6%)] [&:focus-visible]:[outline:1px_solid_var(--ab-orange)] [&:focus-visible]:-outline-offset-[1px]",
          selected ? "midi-piano-roll__velocity-bar--selected" : "",
          editingLocked
            ? "cursor-not-allowed opacity-[0.72] midi-piano-roll__velocity-bar--locked"
            : "",
        ]
          .filter((entry) => entry.length > 0)
          .join(" ");

        return (
          <div
            key={note.id}
            className={classes}
            style={{ left, width }}
            data-testid="piano-roll-velocity-bar"
            data-help="Drag vertically to change the note velocity, or use the arrow keys."
            data-note-id={note.id}
            data-velocity={note.velocity}
            data-selected={selected ? "true" : "false"}
            role="slider"
            tabIndex={0}
            aria-label={`Velocity for ${note.id}`}
            aria-valuemin={1}
            aria-valuemax={127}
            aria-valuenow={note.velocity}
            title={`Velocity ${String(note.velocity)} — drag vertically or use ↑/↓`}
            onPointerDown={(event) => {
              onPointerDown(event, note);
            }}
            onKeyDown={(event) => {
              onKeyDown(event, note);
            }}
          >
            <span
              className={`pointer-events-none block min-h-[2px] w-[100%] midi-piano-roll__velocity-fill ${selected ? "bg-[var(--ab-orange-bright)]" : "bg-[var(--ab-orange)]"}`}
              style={{ height: `${String((note.velocity / 127) * 100)}%` }}
            />
          </div>
        );
      })}
    </div>
  );
}
