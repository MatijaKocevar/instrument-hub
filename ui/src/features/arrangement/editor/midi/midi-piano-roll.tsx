import type { ReactElement } from "react";

import type { ArrangementClipPatch } from "../../../../api/arrangement";
import type {
  ControlArrangementMidiClip,
  ControlArrangementMidiNote,
  ControlTransport,
} from "../../../../api/client";
import type { TimeSignature } from "../../utils/timeline-model";
import { MidiPianoRollBanners } from "./components/midi-piano-roll-banners";
import { MidiPianoRollWorkspace } from "./components/midi-piano-roll-workspace";
import { PianoRollContextMenu } from "./components/piano-roll-context-menu";
import { PianoRollHeader } from "./components/piano-roll-header";
import { PianoRollToolbar } from "./components/piano-roll-toolbar";
import { quantizeOptionsFor } from "./utils/midi-roll-geometry";
import { useMidiRollEditor } from "./hooks/use-midi-roll-editor";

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
      className="[--pr-gutter-width:58px] [--pr-ruler-height:24px] [--pr-velocity-height:62px] [--pr-sustain-height:26px] flex flex-none flex-col h-[clamp(330px,_46vh,_480px)] min-w-[0] min-h-[290px] overflow-hidden [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] [background:#202020] shadow-[var(--ih-shadow)] [&:focus-visible]:[outline:1px_solid_var(--ih-accent)] [&:focus-visible]:-outline-offset-[1px] max-[900px]:[--pr-gutter-width:48px] max-[900px]:[--pr-velocity-height:54px] max-[900px]:h-[clamp(300px,_52vh,_430px)] max-[900px]:min-h-[280px] midi-piano-roll"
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
