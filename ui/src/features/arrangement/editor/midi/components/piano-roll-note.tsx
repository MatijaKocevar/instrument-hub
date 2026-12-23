import { utilityClasses } from "../../../../../class-variants";
import type {
  CSSProperties,
  KeyboardEvent,
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
  ReactElement,
} from "react";

import type { ControlArrangementMidiNote } from "../../../../../api/client";
import { withAlpha } from "../../../utils/arrangement-model";
import {
  MIDI_ROLL_ROW_HEIGHT,
  noteName,
  pitchToY,
  tickToX,
} from "../utils/midi-roll-geometry";

interface PianoRollNoteProps {
  readonly note: ControlArrangementMidiNote;
  readonly colour: string;
  readonly ppq: number;
  readonly pixelsPerQuarter: number;
  readonly selected: boolean;
  readonly editingLocked: boolean;
  readonly dimmed?: boolean;
  readonly draft?: boolean;
  readonly onPointerDown?: (
    event: ReactPointerEvent<HTMLElement>,
    note: ControlArrangementMidiNote,
  ) => void;
  readonly onResizePointerDown?: (
    event: ReactPointerEvent<HTMLElement>,
    note: ControlArrangementMidiNote,
  ) => void;
  readonly onContextMenu?: (
    event: ReactMouseEvent<HTMLElement>,
    note: ControlArrangementMidiNote,
  ) => void;
  readonly onKeySelect?: (noteId: string, additive: boolean) => void;
}

export function PianoRollNote({
  note,
  colour,
  ppq,
  pixelsPerQuarter,
  selected,
  editingLocked,
  dimmed = false,
  draft = false,
  onPointerDown,
  onResizePointerDown,
  onContextMenu,
  onKeySelect,
}: PianoRollNoteProps): ReactElement {
  const left = tickToX(note.startTick, ppq, pixelsPerQuarter);
  const width = Math.max(4, tickToX(note.durationTicks, ppq, pixelsPerQuarter));
  const alpha = 0.34 + (Math.min(127, Math.max(1, note.velocity)) / 127) * 0.5;
  const classes = [
    "midi-piano-roll__note",
    selected ? "midi-piano-roll__note--selected" : "",
    editingLocked ? "midi-piano-roll__note--locked" : "",
    dimmed && !selected ? "opacity-[0.72]" : "",
    draft ? "midi-piano-roll__note--draft" : "",
  ]
    .filter((entry) => entry.length > 0)
    .join(" ");
  const style = {
    left,
    width,
    top: pitchToY(note.pitch) + 1,
    height: MIDI_ROLL_ROW_HEIGHT - 1,
    "--note-bg": withAlpha(colour, alpha),
    "--note-border": withAlpha(colour, 0.95),
    "--note-accent": colour,
  } as CSSProperties;

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key !== "Enter" && event.key !== " ") return;
    if (draft) return;

    event.preventDefault();
    event.stopPropagation();
    onKeySelect?.(note.id, event.shiftKey || event.ctrlKey || event.metaKey);
  };

  return (
    <div
      className={utilityClasses(classes)}
      style={style}
      data-testid={draft ? "piano-roll-add-draft" : "piano-roll-note"}
      data-note-id={note.id}
      data-pitch={note.pitch}
      data-note-name={noteName(note.pitch)}
      data-start-tick={note.startTick}
      data-duration-ticks={note.durationTicks}
      data-velocity={note.velocity}
      data-channel={note.channel}
      data-selected={selected ? "true" : "false"}
      data-draft={draft ? "true" : "false"}
      role={draft ? undefined : "button"}
      tabIndex={draft ? undefined : 0}
      aria-label={
        draft
          ? undefined
          : `${noteName(note.pitch)} note at tick ${String(note.startTick)}, duration ${String(note.durationTicks)}, velocity ${String(note.velocity)}`
      }
      title={`${noteName(note.pitch)} · tick ${String(note.startTick)} · ${String(note.durationTicks)} ticks · vel ${String(note.velocity)}`}
      onPointerDown={
        draft
          ? undefined
          : (event) => {
              onPointerDown?.(event, note);
            }
      }
      onContextMenu={
        draft
          ? undefined
          : (event) => {
              onContextMenu?.(event, note);
            }
      }
      onKeyDown={onKeyDown}
    >
      <span className="overflow-hidden text-[8px] leading-[1] text-ellipsis whitespace-nowrap pointer-events-none midi-piano-roll__note-label">
        {noteName(note.pitch)}
      </span>
      {!draft ? (
        <span
          className="absolute top-[0] right-[0] bottom-[0] z-[2] block w-[7px] [background:linear-gradient(to_right,_transparent,_rgb(255_255_255_/_22%))] [border-right:1px_solid_rgb(255_255_255_/_50%)] opacity-[0] cursor-ew-resize [touch-action:none] [transition:opacity_70ms_linear] [.midi-piano-roll\_\_note:hover_&]:opacity-[0.9] [.midi-piano-roll\_\_note--selected_&]:opacity-[0.9] [.midi-piano-roll\_\_note--locked_&]:opacity-[0.2] [.midi-piano-roll\_\_note--locked_&]:cursor-not-allowed motion-reduce:[transition:none] midi-piano-roll__note-resize"
          data-testid="piano-roll-note-resize"
          data-note-id={note.id}
          title={
            editingLocked
              ? "Stop recording to resize notes"
              : "Drag to resize note"
          }
          onPointerDown={(event) => {
            onResizePointerDown?.(event, note);
          }}
        />
      ) : null}
    </div>
  );
}
