import type { ReactElement } from "react";

import type { ArrangementClipPatch } from "../../../../api/arrangement";
import type {
  ControlArrangementMidiClip,
  ControlArrangementMidiNote,
  ControlTransport,
} from "../../../../api/client";
import type { TimeSignature } from "../../timelineModel";
import { MidiPianoRollBanners } from "./MidiPianoRollBanners";
import { MidiPianoRollWorkspace } from "./MidiPianoRollWorkspace";
import { PianoRollContextMenu } from "./PianoRollContextMenu";
import { PianoRollHeader } from "./PianoRollHeader";
import { PianoRollToolbar } from "./PianoRollToolbar";
import { quantizeOptionsFor } from "./midiRollGeometry";
import { useMidiRollEditor } from "./useMidiRollEditor";
import "./midiRoll.css";
import "./midiRollWorkspace.css";
import "./midiRollLanes.css";

interface MidiPianoRollProps {
  readonly clip: ControlArrangementMidiClip;
  readonly trackName: string;
  readonly ppq: number;
  readonly timeSignature: TimeSignature;
  readonly snapEnabled: boolean;
  readonly snapTicks: number;
  readonly transport: ControlTransport | null;
  readonly editingLocked: boolean;
  readonly onReplaceNotes: (
    clipId: string,
    notes: readonly ControlArrangementMidiNote[],
  ) => Promise<boolean>;
  readonly onQuantizeNotes: (
    clipId: string,
    gridTicks: number,
    quantizeDurations: boolean,
  ) => Promise<boolean>;
  readonly onUpdateClip: (
    clipId: string,
    patch: ArrangementClipPatch,
  ) => Promise<boolean>;
  readonly onSeek: (absoluteTick: number) => void;
  readonly onBlockedEdit?: ((message?: string) => void) | undefined;
  readonly onClose: () => void;
}

export function MidiPianoRoll({
  clip,
  trackName,
  ppq,
  timeSignature,
  snapEnabled,
  snapTicks,
  transport,
  editingLocked,
  onReplaceNotes,
  onQuantizeNotes,
  onUpdateClip,
  onSeek,
  onBlockedEdit,
  onClose,
}: MidiPianoRollProps): ReactElement {
  const editor = useMidiRollEditor({
    clip,
    ppq,
    timeSignature,
    snapEnabled,
    snapTicks,
    editingLocked,
    onReplaceNotes,
    onQuantizeNotes,
    onUpdateClip,
    onBlockedEdit,
    onClose,
  });
  const { focus, notesCtl, viewport, drag, quantize, menuCtl } = editor;

  return (
    <section
      ref={focus.rootRef}
      className="midi-piano-roll"
      data-testid="piano-roll"
      data-clip-id={clip.id}
      data-clip-name={clip.name}
      data-note-count={notesCtl.notes.length}
      data-selected-notes={notesCtl.selectedIds.length}
      data-editing-locked={editingLocked ? "true" : "false"}
      data-drag-mode={drag.dragMode ?? ""}
      data-loop-enabled={editor.loopEnabled ? "true" : "false"}
      data-loop-length-ticks={editor.loopLength}
      data-pixels-per-quarter={viewport.zoom}
      data-sustain-count={clip.sustain.length}
      data-error={notesCtl.error ?? ""}
      tabIndex={0}
      role="region"
      aria-label="MIDI piano roll editor"
      onPointerDownCapture={focus.onPointerDownCapture}
      onKeyDown={editor.onRootKeyDown}
    >
      <PianoRollHeader
        clip={clip}
        trackName={trackName}
        notesCount={notesCtl.notes.length}
        sustainCount={clip.sustain.length}
        ppq={ppq}
        snapEnabled={snapEnabled}
        snapTicks={snapTicks}
        onClose={onClose}
      />

      <PianoRollToolbar
        clip={clip}
        ppq={ppq}
        loopEnabled={editor.loopEnabled}
        loopLength={editor.loopLength}
        editingLocked={editingLocked}
        quantizeOptions={quantizeOptionsFor(ppq)}
        quantizeGrid={quantize.quantizeGrid}
        quantizeDurations={quantize.quantizeDurations}
        quantizeBusy={notesCtl.quantizeBusy}
        notesCount={notesCtl.notes.length}
        zoom={viewport.zoom}
        canZoomIn={viewport.canZoomIn}
        canZoomOut={viewport.canZoomOut}
        onQuantizeGridChange={quantize.setQuantizeGrid}
        onQuantizeDurationsChange={quantize.setQuantizeDurations}
        onApplyQuantize={editor.onApplyQuantize}
        onSetLoopLength={editor.onSetLoopLength}
        onZoomIn={viewport.zoomIn}
        onZoomOut={viewport.zoomOut}
        onZoomFit={viewport.fitToWidth}
        onError={notesCtl.showError}
      />

      <MidiPianoRollBanners
        editingLocked={editingLocked}
        error={notesCtl.error}
        onDismissError={notesCtl.clearError}
      />

      <MidiPianoRollWorkspace
        clip={clip}
        notes={editor.displayNotes}
        selectedIds={notesCtl.selectedIds}
        drag={drag}
        loopEnabled={editor.loopEnabled}
        loopLength={editor.loopLength}
        ppq={ppq}
        timeSignature={timeSignature}
        snapEnabled={snapEnabled}
        snapTicks={snapTicks}
        transport={transport}
        editingLocked={editingLocked}
        viewport={viewport}
        onSeek={onSeek}
        onNoteContextMenu={menuCtl.onNoteContextMenu}
        onGridContextMenu={menuCtl.onGridContextMenu}
        onLoopKeyDown={editor.onLoopKeyDown}
        onCommitVelocity={editor.onCommitVelocity}
        onNoteKeySelect={notesCtl.toggleNoteSelection}
      />

      {menuCtl.menu !== null ? (
        <PianoRollContextMenu
          menu={menuCtl.menu}
          selectedCount={notesCtl.selectedIds.length}
          editingLocked={editingLocked}
          onDuplicate={menuCtl.onDuplicate}
          onDelete={menuCtl.onDelete}
          onAddAt={menuCtl.onAddAt}
          onClose={menuCtl.closeMenu}
        />
      ) : null}
    </section>
  );
}
