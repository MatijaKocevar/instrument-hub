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
  const alpha = 0.72 + (Math.min(127, Math.max(1, note.velocity)) / 127) * 0.22;
  const classes = [
    "midi-piano-roll__note",
    "border-box absolute flex min-w-[4px] items-center overflow-hidden px-[2px] border border-[var(--ab-line)] [background:var(--note-bg)] text-[var(--ab-text-bright)] cursor-grab [touch-action:none] select-none [transition:filter_70ms_linear] [&:hover]:[filter:brightness(1.12)] [&:focus-visible]:[outline:1px_solid_var(--ab-orange)] [&:focus-visible]:outline-offset-0 motion-reduce:[transition:none]",
    draft
      ? "z-[6] [outline:1px_dashed_var(--ab-orange)] outline-offset-0 opacity-[0.85] pointer-events-none midi-piano-roll__note--draft"
      : selected
        ? "z-[5] [outline:1px_solid_var(--ab-orange)] outline-offset-0 [box-shadow:inset_0_0_0_1px_rgb(255_255_255_/_70%)] midi-piano-roll__note--selected"
        : "z-[4]",
    editingLocked ? "cursor-not-allowed midi-piano-roll__note--locked" : "",
    dimmed && !selected ? "opacity-[0.72]" : "",
  ]
    .filter((entry) => entry.length > 0)
    .join(" ");
  const style = {
    left,
    width,
    top: pitchToY(note.pitch) + 1,
    height: MIDI_ROLL_ROW_HEIGHT - 1,
    "--note-bg": withAlpha(colour, alpha),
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
      className={classes}
      style={style}
      data-testid={draft ? "piano-roll-add-draft" : "piano-roll-note"}
      data-help={
        draft
          ? undefined
          : `${noteName(note.pitch)} note. Drag to move it, drag the right edge to resize it, or right-click for actions.`
      }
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
      <span className="pointer-events-none overflow-hidden text-[8px] leading-[1] text-ellipsis whitespace-nowrap midi-piano-roll__note-label">
        {noteName(note.pitch)}
      </span>
      {!draft ? (
        <span
          className="absolute top-[0] right-[0] bottom-[0] z-[2] block w-[5px] [background:var(--ab-orange-bright)] opacity-[0] cursor-ew-resize [touch-action:none] [transition:opacity_70ms_linear] [.midi-piano-roll__note:hover_&]:opacity-[0.9] [.midi-piano-roll__note--selected_&]:opacity-[0.9] [.midi-piano-roll__note--locked_&]:opacity-[0.2] [.midi-piano-roll__note--locked_&]:cursor-not-allowed motion-reduce:[transition:none] midi-piano-roll__note-resize"
          data-testid="piano-roll-note-resize"
          data-help="Drag the right edge of the note to change its duration."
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
