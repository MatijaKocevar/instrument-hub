import type {
  KeyboardEvent as ReactKeyboardEvent,
  MouseEvent as ReactMouseEvent,
  ReactElement,
} from "react";

import type {
  ControlArrangementMidiClip,
  ControlArrangementMidiNote,
  ControlTransport,
} from "../../../../../api/client";
import type { TimeSignature } from "../../../utils/timeline-model";
import type { ScaleModeId } from "../utils/midi-roll-scale";
import { PianoRollGrid } from "./piano-roll-grid";
import { PianoRollKeyboard } from "./piano-roll-keyboard";
import { PianoRollRuler } from "./piano-roll-ruler";
import { PianoRollSustainRow } from "./piano-roll-sustain-row";
import { PianoRollVelocityLane } from "./piano-roll-velocity-lane";
import type { MidiRollDragController } from "../hooks/use-midi-roll-drag";
import type { MidiRollViewport } from "../hooks/use-midi-roll-viewport";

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
  readonly scaleEnabled: boolean;
  readonly scaleRoot: number;
  readonly scaleMode: ScaleModeId;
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
  scaleEnabled,
  scaleRoot,
  scaleMode,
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
    <div className="grid flex-auto grid-cols-[var(--pr-gutter-width)_minmax(0,_1fr)] grid-rows-[var(--pr-ruler-height)_minmax(0,_1fr)_var(--pr-velocity-height)_var(--pr-sustain-height)] min-w-[0] min-h-[0] midi-piano-roll__workspace">
      <div
        className="flex items-center justify-center min-w-[0] [border-right:1px_solid_var(--ih-border)] [background:linear-gradient(180deg,_#262626_0%,_#202020_100%)] text-[var(--ih-muted)] text-[9px] font-bold tracking-[0.06em] uppercase select-none [border-bottom:1px_solid_var(--ih-border)] midi-piano-roll__corner"
        aria-hidden="true"
      >
        Pitch
      </div>
      <div className="relative min-w-[0] overflow-hidden [border-bottom:1px_solid_var(--ih-border)] [background:linear-gradient(180deg,_#242424_0%,_#1f1f1f_100%)] midi-piano-roll__ruler-viewport">
        <div
          className="relative h-[100%] [will-change:transform] midi-piano-roll__ruler-content"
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

      <div className="relative min-w-[0] min-h-[0] overflow-hidden [background:#1a1a1a] midi-piano-roll__keys-viewport">
        <div
          className="relative w-[100%] [will-change:transform] midi-piano-roll__keys-content"
          style={{ transform: `translateY(${String(-scrollTop)}px)` }}
        >
          <PianoRollKeyboard
            scaleEnabled={scaleEnabled}
            scaleRoot={scaleRoot}
            scaleMode={scaleMode}
          />
        </div>
      </div>

      <div
        ref={gridRef}
        className="relative min-w-[0] min-h-[0] overflow-auto [overscroll-behavior:contain] [background:#171717] [scrollbar-width:thin] midi-piano-roll__grid-viewport"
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
          scaleEnabled={scaleEnabled}
          scaleRoot={scaleRoot}
          scaleMode={scaleMode}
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

      <div className="flex items-center justify-center min-w-[0] [border-right:1px_solid_var(--ih-border)] [background:linear-gradient(180deg,_#262626_0%,_#202020_100%)] text-[var(--ih-muted)] text-[9px] font-bold tracking-[0.06em] uppercase select-none [border-top:1px_solid_var(--ih-border)] midi-piano-roll__lane-gutter">
        Vel
      </div>
      <div className="relative min-w-[0] min-h-[0] overflow-hidden [border-top:1px_solid_var(--ih-border)] [background:#161616] midi-piano-roll__lane-viewport">
        <div
          className="relative h-[100%] [will-change:transform] midi-piano-roll__lane-content"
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
        className="flex items-center justify-center min-w-[0] [border-right:1px_solid_var(--ih-border)] [background:linear-gradient(180deg,_#262626_0%,_#202020_100%)] text-[var(--ih-muted)] text-[9px] font-bold tracking-[0.06em] uppercase select-none [border-top:1px_solid_var(--ih-border)] midi-piano-roll__lane-gutter"
        data-testid="piano-roll-sustain-gutter"
        title="Sustain (CC64) events are preserved by note edits"
      >
        CC64
      </div>
      <div className="relative min-w-[0] min-h-[0] overflow-hidden [border-top:1px_solid_var(--ih-border)] [background:#161616] midi-piano-roll__lane-viewport">
        <div
          className="relative h-[100%] [will-change:transform] midi-piano-roll__lane-content"
          style={laneStyle}
        >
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
