import type {
  KeyboardEvent as ReactKeyboardEvent,
  MouseEvent as ReactMouseEvent,
  ReactElement,
} from "react";

import type {
  ControlArrangementMidiClip,
  ControlArrangementMidiNote,
  ControlTransport,
} from "../../../../api/client";
import type { TimeSignature } from "../../timelineModel";
import { PianoRollGrid } from "./PianoRollGrid";
import { PianoRollKeyboard } from "./PianoRollKeyboard";
import { PianoRollRuler } from "./PianoRollRuler";
import { PianoRollSustainRow } from "./PianoRollSustainRow";
import { PianoRollVelocityLane } from "./PianoRollVelocityLane";
import type { MidiRollDragController } from "./useMidiRollDrag";
import type { MidiRollViewport } from "./useMidiRollViewport";

interface MidiPianoRollWorkspaceProps {
  readonly clip: ControlArrangementMidiClip;
  readonly notes: readonly ControlArrangementMidiNote[];
  readonly selectedIds: readonly string[];
  readonly drag: MidiRollDragController;
  readonly loopEnabled: boolean;
  readonly loopLength: number;
  readonly ppq: number;
  readonly timeSignature: TimeSignature;
  readonly snapEnabled: boolean;
  readonly snapTicks: number;
  readonly transport: ControlTransport | null;
  readonly editingLocked: boolean;
  readonly viewport: MidiRollViewport;
  readonly onSeek: (absoluteTick: number) => void;
  readonly onNoteContextMenu: (
    event: ReactMouseEvent<HTMLElement>,
    note: ControlArrangementMidiNote,
  ) => void;
  readonly onGridContextMenu: (event: ReactMouseEvent<HTMLElement>) => void;
  readonly onLoopKeyDown: (event: ReactKeyboardEvent<HTMLElement>) => void;
  readonly onCommitVelocity: (
    notes: readonly ControlArrangementMidiNote[],
  ) => void;
  readonly onNoteKeySelect: (noteId: string, additive: boolean) => void;
}

export function MidiPianoRollWorkspace({
  clip,
  notes,
  selectedIds,
  drag,
  loopEnabled,
  loopLength,
  ppq,
  timeSignature,
  snapEnabled,
  snapTicks,
  transport,
  editingLocked,
  viewport,
  onSeek,
  onNoteContextMenu,
  onGridContextMenu,
  onLoopKeyDown,
  onCommitVelocity,
  onNoteKeySelect,
}: MidiPianoRollWorkspaceProps): ReactElement {
  const { gridRef, zoom, scrollLeft, scrollTop, contentWidth } = viewport;
  const laneStyle = {
    width: contentWidth,
    transform: `translateX(${String(-scrollLeft)}px)`,
  };

  return (
    <div className="midi-piano-roll__workspace">
      <div className="midi-piano-roll__corner" aria-hidden="true">
        Pitch
      </div>
      <div className="midi-piano-roll__ruler-viewport">
        <div
          className="midi-piano-roll__ruler-content"
          style={{
            width: contentWidth,
            transform: `translateX(${String(-scrollLeft)}px)`,
          }}
        >
          <PianoRollRuler
            clipStartTick={clip.startTick}
            lengthTicks={clip.lengthTicks}
            ppq={ppq}
            pixelsPerQuarter={zoom}
            timeSignature={timeSignature}
            snapEnabled={snapEnabled}
            snapTicks={snapTicks}
            onSeek={(relativeTick) => {
              onSeek(clip.startTick + relativeTick);
            }}
          />
        </div>
      </div>

      <div className="midi-piano-roll__keys-viewport">
        <div
          className="midi-piano-roll__keys-content"
          style={{ transform: `translateY(${String(-scrollTop)}px)` }}
        >
          <PianoRollKeyboard />
        </div>
      </div>

      <div
        ref={gridRef}
        className="midi-piano-roll__grid-viewport"
        data-testid="piano-roll-grid-viewport"
        data-scroll-left={Math.round(scrollLeft)}
        data-scroll-top={Math.round(scrollTop)}
        onScroll={viewport.onGridScroll}
      >
        <PianoRollGrid
          clip={clip}
          notes={notes}
          selectedIds={selectedIds}
          addDraft={drag.addDraft}
          loopEnabled={loopEnabled}
          loopLength={loopLength}
          loopDraftActive={drag.loopDraft !== null}
          ppq={ppq}
          pixelsPerQuarter={zoom}
          contentWidth={contentWidth}
          timeSignature={timeSignature}
          snapEnabled={snapEnabled}
          snapTicks={snapTicks}
          editingLocked={editingLocked}
          transport={transport}
          dragMode={drag.dragMode}
          onNotePointerDown={drag.beginNotePointerDown}
          onResizePointerDown={drag.beginResizePointerDown}
          onGridPointerDown={drag.beginGridPointerDown}
          onNoteContextMenu={onNoteContextMenu}
          onGridContextMenu={onGridContextMenu}
          onLoopPointerDown={drag.beginLoopPointerDown}
          onLoopKeyDown={onLoopKeyDown}
          onNoteKeySelect={onNoteKeySelect}
        />
      </div>

      <div className="midi-piano-roll__lane-gutter">Vel</div>
      <div className="midi-piano-roll__lane-viewport">
        <div
          className="midi-piano-roll__lane-content"
          data-testid="piano-roll-velocity-content"
          style={laneStyle}
        >
          <PianoRollVelocityLane
            notes={notes}
            selectedIds={selectedIds}
            ppq={ppq}
            pixelsPerQuarter={zoom}
            editingLocked={editingLocked}
            onPointerDown={drag.beginVelocityPointerDown}
            onCommitVelocity={onCommitVelocity}
          />
        </div>
      </div>

      <div
        className="midi-piano-roll__lane-gutter"
        data-testid="piano-roll-sustain-gutter"
        title="Sustain (CC64) events are preserved by note edits"
      >
        CC64
      </div>
      <div className="midi-piano-roll__lane-viewport">
        <div className="midi-piano-roll__lane-content" style={laneStyle}>
          <PianoRollSustainRow
            events={clip.sustain}
            loopEnabled={loopEnabled}
            loopLength={loopLength}
            ppq={ppq}
            pixelsPerQuarter={zoom}
            contentWidth={contentWidth}
          />
        </div>
      </div>
    </div>
  );
}
