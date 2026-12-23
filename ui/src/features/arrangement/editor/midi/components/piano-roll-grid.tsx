import type {
  KeyboardEvent as ReactKeyboardEvent,
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
  ReactElement,
} from "react";

import type {
  ControlArrangementMidiClip,
  ControlArrangementMidiNote,
  ControlTransport,
} from "../../../../../api/client";
import type { TimeSignature } from "../../../utils/timeline-model";
import { MIDI_ROLL_GRID_HEIGHT } from "../utils/midi-roll-geometry";
import { isPitchInScale, type ScaleModeId } from "../utils/midi-roll-scale";
import { PianoRollLoopLayer } from "./piano-roll-loop-layer";
import { PianoRollNote } from "./piano-roll-note";
import { PianoRollPlayhead } from "./piano-roll-playhead";
import { PianoRollRows } from "./piano-roll-rows";

interface PianoRollGridProps {
  readonly clip: ControlArrangementMidiClip;
  readonly notes: readonly ControlArrangementMidiNote[];
  readonly selectedIds: readonly string[];
  readonly addDraft: ControlArrangementMidiNote | null;
  readonly loopEnabled: boolean;
  readonly loopLength: number;
  readonly loopDraftActive: boolean;
  readonly ppq: number;
  readonly pixelsPerQuarter: number;
  readonly contentWidth: number;
  readonly timeSignature: TimeSignature;
  readonly snapEnabled: boolean;
  readonly snapTicks: number;
  readonly scaleEnabled: boolean;
  readonly scaleRoot: number;
  readonly scaleMode: ScaleModeId;
  readonly editingLocked: boolean;
  readonly transport: ControlTransport | null;
  readonly dragMode: string | null;
  readonly onNotePointerDown: (
    event: ReactPointerEvent<HTMLElement>,
    note: ControlArrangementMidiNote,
  ) => void;
  readonly onResizePointerDown: (
    event: ReactPointerEvent<HTMLElement>,
    note: ControlArrangementMidiNote,
  ) => void;
  readonly onGridPointerDown: (event: ReactPointerEvent<HTMLElement>) => void;
  readonly onNoteContextMenu: (
    event: ReactMouseEvent<HTMLElement>,
    note: ControlArrangementMidiNote,
  ) => void;
  readonly onGridContextMenu: (event: ReactMouseEvent<HTMLElement>) => void;
  readonly onLoopPointerDown: (event: ReactPointerEvent<HTMLElement>) => void;
  readonly onLoopKeyDown: (event: ReactKeyboardEvent<HTMLElement>) => void;
  readonly onNoteKeySelect: (noteId: string, additive: boolean) => void;
}

export function PianoRollGrid({
  clip,
  notes,
  selectedIds,
  addDraft,
  loopEnabled,
  loopLength,
  loopDraftActive,
  ppq,
  pixelsPerQuarter,
  contentWidth,
  timeSignature,
  snapEnabled,
  snapTicks,
  scaleEnabled,
  scaleRoot,
  scaleMode,
  editingLocked,
  transport,
  dragMode,
  onNotePointerDown,
  onResizePointerDown,
  onGridPointerDown,
  onNoteContextMenu,
  onGridContextMenu,
  onLoopPointerDown,
  onLoopKeyDown,
  onNoteKeySelect,
}: PianoRollGridProps): ReactElement {
  return (
    <div
      className="relative [background:var(--ab-inset)] cursor-crosshair [touch-action:none] select-none [-webkit-user-select:none] [&[data-drag-mode=move]]:cursor-grabbing [&[data-drag-mode=resize]]:cursor-ew-resize midi-piano-roll__grid-content"
      data-testid="piano-roll-grid-content"
      data-help="Click the grid to add a note at the snapped position; drag notes to move them or right-click for actions."
      data-clip-id={clip.id}
      data-length-ticks={clip.lengthTicks}
      data-loop-enabled={loopEnabled ? "true" : "false"}
      data-loop-length-ticks={loopLength}
      data-note-count={notes.length}
      data-sustain-count={clip.sustain.length}
      data-ppq={ppq}
      data-pixels-per-quarter={pixelsPerQuarter}
      data-drag-mode={dragMode ?? ""}
      style={{ width: contentWidth, height: MIDI_ROLL_GRID_HEIGHT }}
      onPointerDown={onGridPointerDown}
      onContextMenu={(event) => {
        onGridContextMenu(event);
      }}
    >
      <PianoRollRows
        clipStartTick={clip.startTick}
        ppq={ppq}
        pixelsPerQuarter={pixelsPerQuarter}
        timeSignature={timeSignature}
        snapEnabled={snapEnabled}
        snapTicks={snapTicks}
        scaleEnabled={scaleEnabled}
        scaleRoot={scaleRoot}
        scaleMode={scaleMode}
      />
      <PianoRollLoopLayer
        clipLengthTicks={clip.lengthTicks}
        notes={notes}
        loopEnabled={loopEnabled}
        loopLength={loopLength}
        loopDraftActive={loopDraftActive}
        ppq={ppq}
        pixelsPerQuarter={pixelsPerQuarter}
        contentWidth={contentWidth}
        onLoopPointerDown={onLoopPointerDown}
        onLoopKeyDown={onLoopKeyDown}
      />
      {notes.map((note) => (
        <PianoRollNote
          key={note.id}
          note={note}
          colour={clip.colour}
          ppq={ppq}
          pixelsPerQuarter={pixelsPerQuarter}
          selected={selectedIds.includes(note.id)}
          editingLocked={editingLocked}
          dimmed={
            scaleEnabled && !isPitchInScale(note.pitch, scaleRoot, scaleMode)
          }
          onPointerDown={onNotePointerDown}
          onResizePointerDown={onResizePointerDown}
          onContextMenu={onNoteContextMenu}
          onKeySelect={onNoteKeySelect}
        />
      ))}
      {addDraft !== null ? (
        <PianoRollNote
          note={addDraft}
          colour={clip.colour}
          ppq={ppq}
          pixelsPerQuarter={pixelsPerQuarter}
          selected
          editingLocked={editingLocked}
          draft
        />
      ) : null}
      <PianoRollPlayhead
        transport={transport}
        clipStartTick={clip.startTick}
        lengthTicks={clip.lengthTicks}
        ppq={ppq}
        pixelsPerQuarter={pixelsPerQuarter}
      />
    </div>
  );
}
