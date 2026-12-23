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
import type { ScaleModeId } from "./utils/midi-roll-scale";
import { useMidiRollEditor } from "./hooks/use-midi-roll-editor";

interface MidiPianoRollProps {
  readonly clip: ControlArrangementMidiClip;
  readonly trackName: string;
  readonly ppq: number;
  readonly timeSignature: TimeSignature;
  readonly snapEnabled: boolean;
  readonly snapTicks: number;
  readonly scaleEnabled: boolean;
  readonly scaleRoot: number;
  readonly scaleMode: ScaleModeId;
  readonly transport: ControlTransport | null;
  readonly editingLocked: boolean;
  readonly onScaleEnabledChange: (enabled: boolean) => void;
  readonly onScaleRootChange: (root: number) => void;
  readonly onScaleModeChange: (mode: ScaleModeId) => void;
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
  scaleEnabled,
  scaleRoot,
  scaleMode,
  transport,
  editingLocked,
  onScaleEnabledChange,
  onScaleRootChange,
  onScaleModeChange,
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
      className="[--pr-gutter-width:38px] [--pr-ruler-height:24px] [--pr-velocity-height:54px] [--pr-sustain-height:22px] flex flex-auto flex-col min-w-[0] min-h-[0] overflow-hidden [background:var(--ab-stage)] [&:focus-visible]:[outline:1px_solid_var(--ab-orange)] [&:focus-visible]:-outline-offset-[1px] max-[900px]:[--pr-gutter-width:34px] max-[900px]:[--pr-velocity-height:48px] midi-piano-roll"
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
      data-scale-enabled={scaleEnabled ? "true" : "false"}
      data-scale-root={scaleRoot}
      data-scale-mode={scaleMode}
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
        scaleEnabled={scaleEnabled}
        scaleRoot={scaleRoot}
        scaleMode={scaleMode}
        zoom={viewport.zoom}
        canZoomIn={viewport.canZoomIn}
        canZoomOut={viewport.canZoomOut}
        onScaleEnabledChange={onScaleEnabledChange}
        onScaleRootChange={onScaleRootChange}
        onScaleModeChange={onScaleModeChange}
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
        scaleEnabled={scaleEnabled}
        scaleRoot={scaleRoot}
        scaleMode={scaleMode}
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
