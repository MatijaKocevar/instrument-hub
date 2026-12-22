import { variantClass } from "../../class-variants";
import { useCallback, useEffect, useState } from "react";
import type { ReactElement } from "react";

import type { ControlArrangementClip } from "../../api/client";
import type { ArrangementPageProps } from "./types/arrangement-types";
import { ArrangementHeader } from "./components/arrangement-header";
import { ArrangementStatus } from "./components/arrangement-status";
import { ClipContextMenu } from "./components/clip-context-menu";
import { ClipInspector } from "./components/clip-inspector";
import { RecordingStatusBanner } from "./components/recording-status-banner";
import { RecoveryPrompt } from "./components/recovery-prompt";
import { AudioWaveformEditor } from "./editor/audio/audio-waveform-editor";
import { MidiPianoRoll } from "./editor/midi/midi-piano-roll";
import { TimelineViewport } from "./components/timeline-viewport";
import { TrackHeaderColumn } from "./components/track-header-column";
import { TransportBar } from "./transport/components/transport-bar";
import { useArrangementClipCommands } from "./hooks/use-arrangement-clip-commands";
import { useArrangementData } from "./hooks/use-arrangement-data";
import { useArrangementEditing } from "./hooks/use-arrangement-editing";
import { useArrangementPrefs } from "./hooks/use-arrangement-prefs";
import { useArrangementRecording } from "./hooks/use-arrangement-recording";
import { useArrangementTransport } from "./hooks/use-arrangement-transport";
import { useTimelineViewport } from "./hooks/use-timeline-viewport";
import { isRecordingBusyPhase } from "./utils/recording-model";

export function ArrangementPage({
  state,
  connectionPhase,
  live,
  project,
  midi,
  midiError,
  midiBusy,
  arrangement,
  arrangementLoading,
  arrangementError,
  arrangementPeaks,
  arrangementPeakErrors,
  spool,
  spoolLoading,
  spoolError,
  spoolBusyTakeId,
  onRecoverTake,
  onDiscardTake,
  onReloadSpool,
  onRetry,
  onReloadMidi,
  onSetMidiInput,
  onRenameTrack,
  onSetTrackMute,
  onSetTrackSolo,
  onLoadPeaks,
  onUpdateTransport,
  onPatchTrack,
  onSetSnapTicks,
  onUndo,
  onRedo,
  onStartRecording,
  onStopRecording,
  onMoveClip,
  onUpdateClip,
  onDeleteClip,
  onSplitClip,
  onDuplicateClip,
  onCreateClip,
  onReplaceNotes,
  onQuantizeNotes,
}: ArrangementPageProps): ReactElement {
  const prefs = useArrangementPrefs();
  const data = useArrangementData(state, arrangement, midi);
  const offline = connectionPhase === "offline";
  const recording = useArrangementRecording({
    recording: data.recording,
    transport: data.transport,
    onPatchTrack,
  });
  const viewport = useTimelineViewport({
    ppq: data.ppq,
    timeSignature: data.timeSignature,
    maxClipEndTick: data.clipMap.maxEndTick,
    loopEndTick: data.transport?.loop.endTick ?? 0,
    transport: data.transport,
    followEnabled: prefs.followEnabled,
    projectKey: project.path,
  });
  const clips = arrangement?.clips ?? [];
  const editingLocked = isRecordingBusyPhase(recording.phase);
  const editing = useArrangementEditing({
    clips,
    tracks: data.tracks,
    audioAssets: data.audioAssets,
    ppq: data.ppq,
    pixelsPerQuarter: viewport.pixelsPerQuarter,
    transport: data.transport,
    snapEnabled: prefs.snapEnabled,
    snapTicks: data.snapTicks,
    editingLocked,
    onUpdateClip,
    onMoveClip,
    onCreateClip,
  });
  const commands = useArrangementClipCommands({
    clips,
    ppq: data.ppq,
    pixelsPerQuarter: viewport.pixelsPerQuarter,
    transport: data.transport,
    editing,
    onUpdateClip,
    onDeleteClip,
    onSplitClip,
    onDuplicateClip: (clipId) => onDuplicateClip(clipId, {}),
  });
  const actions = useArrangementTransport({
    transport: data.transport,
    recording: data.recording,
    engine: data.engine,
    offline,
    ppq: data.ppq,
    viewport,
    prefs,
    canUndo: data.canUndo,
    canRedo: data.canRedo,
    onUpdateTransport,
    onUndo,
    onRedo,
    onStartRecording,
    onStopRecording,
    editingLocked,
    hasSelection: editing.selectedIds.length > 0,
    onDeleteSelection: commands.deleteSelected,
    onDuplicateSelection: commands.duplicateSelected,
    onCopySelection: commands.copySelected,
    onPaste: commands.pasteAtPlayhead,
    onSplitSelection: commands.splitSelected,
    onCancelInteraction: commands.cancelInteraction,
    onBlockedEdit: editing.handleBlockedEdit,
  });
  const loading = arrangementLoading || state === null;
  const selectedClip = editing.selectedClips[0] ?? null;
  const clipboardCount = editing.clipboard.clipboard?.clips.length ?? 0;
  const [midiEditorOpen, setMidiEditorOpen] = useState(false);
  const [audioEditorOpen, setAudioEditorOpen] = useState(false);
  const singleSelected =
    editing.selectedClips.length === 1 ? editing.selectedClips[0] : null;
  const editorClip =
    midiEditorOpen &&
    singleSelected !== null &&
    singleSelected !== undefined &&
    singleSelected.type === "midi"
      ? singleSelected
      : null;
  const audioEditorClip =
    audioEditorOpen &&
    singleSelected !== null &&
    singleSelected !== undefined &&
    singleSelected.type === "audio"
      ? singleSelected
      : null;
  const peakErrors = arrangementPeakErrors ?? {};

  useEffect(() => {
    if (!midiEditorOpen) return;

    if (
      editing.selectedClips.length !== 1 ||
      singleSelected === null ||
      singleSelected === undefined ||
      singleSelected.type !== "midi"
    )
      setMidiEditorOpen(false);
  }, [editing.selectedClips.length, midiEditorOpen, singleSelected]);

  useEffect(() => {
    if (!audioEditorOpen) return;

    if (
      editing.selectedClips.length !== 1 ||
      singleSelected === null ||
      singleSelected === undefined ||
      singleSelected.type !== "audio"
    )
      setAudioEditorOpen(false);
  }, [audioEditorOpen, editing.selectedClips.length, singleSelected]);

  const openMidiEditor = useCallback(
    (clipId: string): void => {
      const target = clips.find((clip) => clip.id === clipId);

      if (target === undefined || target.type !== "midi") return;

      editing.selection.selectOnly(clipId);
      setAudioEditorOpen(false);
      setMidiEditorOpen(true);
    },
    [clips, editing.selection],
  );

  const openAudioEditor = useCallback(
    (clipId: string): void => {
      const target = clips.find((clip) => clip.id === clipId);

      if (target === undefined || target.type !== "audio") return;

      editing.selection.selectOnly(clipId);
      setMidiEditorOpen(false);
      setAudioEditorOpen(true);
    },
    [clips, editing.selection],
  );

  const onClipDoubleClick = useCallback(
    (_event: unknown, clip: ControlArrangementClip): void => {
      if (clip.type === "midi") openMidiEditor(clip.id);
      else openAudioEditor(clip.id);
    },
    [openAudioEditor, openMidiEditor],
  );

  return (
    <section
      className="[--arrangement-header-width:264px] [--arrangement-inspector-width:272px] [--arrangement-lane-height:132px] [--arrangement-ruler-height:30px] flex flex-auto flex-col gap-[var(--ih-space-2)] min-w-[0] min-h-[0] max-[900px]:[--arrangement-header-width:184px] max-[900px]:[--arrangement-lane-height:126px] max-[640px]:[--arrangement-lane-height:126px] arrangement"
      data-testid="arrangement-page"
      data-engine-state={data.engine.state}
      data-engine-active={data.engine.active ? "true" : "false"}
      data-engine-ready={data.engine.ready ? "true" : "false"}
      data-clip-count={data.clipMap.total}
      data-selected-count={editing.selectedClips.length}
      data-editing-locked={editingLocked ? "true" : "false"}
      data-editor-clip-id={editorClip?.id ?? ""}
      data-audio-editor-clip-id={audioEditorClip?.id ?? ""}
      data-clipboard-count={clipboardCount}
      data-recording={recording.recordingActive ? "true" : "false"}
      data-recording-state={recording.phase}
      data-armed-count={recording.armedCount}
      data-recording-error={recording.error}
      data-tempo-locked={data.transport?.tempoLocked ? "true" : "false"}
      data-connection={connectionPhase}
      data-live={live ? "true" : "false"}
      data-project-state={project.state}
    >
      <ArrangementHeader
        engine={data.engine}
        project={project}
        selectedClipId={selectedClip?.id ?? null}
        selectedClipName={selectedClip?.name ?? null}
        selectedCount={editing.selectedClips.length}
      />

      <TransportBar
        engine={data.engine}
        offline={offline}
        transport={data.transport}
        recording={data.recording}
        ppq={data.ppq}
        timeSignature={data.timeSignature}
        viewport={viewport}
        snapEnabled={prefs.snapEnabled}
        snapTicks={data.snapTicks}
        followEnabled={prefs.followEnabled}
        canUndo={data.canUndo}
        canRedo={data.canRedo}
        recordBusy={actions.recordBusy}
        shortcutsOpen={actions.shortcutsOpen}
        onUpdateTransport={onUpdateTransport}
        onSetSnapEnabled={prefs.setSnapEnabled}
        onSetFollowEnabled={prefs.setFollowEnabled}
        onSetSnapTicks={onSetSnapTicks}
        onToggleShortcuts={actions.toggleShortcuts}
        onUndo={actions.undo}
        onRedo={actions.redo}
        onStop={actions.stop}
        onToggleRecord={actions.toggleRecord}
      />

      <ArrangementStatus
        engine={data.engine}
        connectionPhase={connectionPhase}
        live={live}
        loading={loading}
        error={arrangementError}
        loaded={arrangement !== null}
        totalClips={data.clipMap.total}
        onRetry={onRetry}
      />

      <RecordingStatusBanner
        recording={data.recording}
        phase={recording.phase}
        tracks={data.tracks}
        loopEnabled={data.transport?.loop.enabled === true}
      />

      <RecoveryPrompt
        spool={spool}
        loading={spoolLoading}
        error={spoolError}
        busyTakeId={spoolBusyTakeId}
        tracks={data.tracks}
        recordingActive={recording.recordingActive}
        onRecover={onRecoverTake}
        onDiscard={onDiscardTake}
        onReload={onReloadSpool}
      />

      {editing.notice !== null ? (
        <div
          className={`flex items-center justify-between gap-[8px] p-[6px_10px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] text-[12px] arrangement-edit-notice ${variantClass("arrangement-edit-notice--", editing.notice.kind)} arrangement-edit-notice--${editing.notice.kind}`}
          data-testid="arrangement-edit-notice"
          data-kind={editing.notice.kind}
          role={editing.notice.kind === "error" ? "alert" : "status"}
        >
          <span>{editing.notice.text}</span>
          <button
            type="button"
            className="flex-none p-[0_5px] [border:0] rounded-[3px] [background:transparent] text-[inherit] [font:inherit] text-[14px] leading-[1] cursor-pointer [&:hover]:[background:rgb(255_255_255_/_10%)] arrangement-edit-notice__dismiss"
            data-testid="arrangement-edit-notice-dismiss"
            aria-label="Dismiss editing notice"
            onClick={editing.dismissNotice}
          >
            ×
          </button>
        </div>
      ) : null}

      {loading ? (
        <div
          className="flex flex-auto flex-col gap-[8px] min-h-[0] p-[8px] arrangement__loading"
          data-testid="arrangement-skeleton"
          aria-hidden="true"
        >
          <span className="h-[72px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:linear-gradient(_90deg,_var(--ih-panel)_0%,_var(--ih-panel-raised)_50%,_var(--ih-panel)_100%_)] [background-size:200%_100%] animate-[arrangement-shimmer_1.4s_linear_infinite] motion-reduce:animate-none arrangement__loading-row" />
          <span className="h-[72px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:linear-gradient(_90deg,_var(--ih-panel)_0%,_var(--ih-panel-raised)_50%,_var(--ih-panel)_100%_)] [background-size:200%_100%] animate-[arrangement-shimmer_1.4s_linear_infinite] motion-reduce:animate-none arrangement__loading-row" />
          <span className="h-[72px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:linear-gradient(_90deg,_var(--ih-panel)_0%,_var(--ih-panel-raised)_50%,_var(--ih-panel)_100%_)] [background-size:200%_100%] animate-[arrangement-shimmer_1.4s_linear_infinite] motion-reduce:animate-none arrangement__loading-row" />
        </div>
      ) : data.tracks.length === 0 ? (
        <div
          className="flex flex-none flex-col items-center justify-center gap-[4px] min-h-[180px] p-[24px] [border:1px_dashed_var(--ih-border-strong)] rounded-[var(--ih-radius)] [background:var(--ih-inset)] text-center arrangement-empty-tracks"
          data-testid="arrangement-no-tracks"
          role="status"
        >
          <p className="m-[0] text-[var(--ih-text-bright)] text-[15px] font-semibold arrangement-empty-tracks__title">
            No tracks yet
          </p>
          <p className="max-w-[420px] m-[0] text-[var(--ih-muted)] text-[12px] leading-[1.45] arrangement-empty-tracks__body">
            Add an instrument or audio track to the project to record. Empty
            projects cannot arm or record tracks.
          </p>
        </div>
      ) : (
        <div
          className="grid grid-cols-[var(--arrangement-header-width)_minmax(0,_1fr)_var(--arrangement-inspector-width)] [align-content:start] items-start flex-auto min-h-[0] overflow-x-hidden overflow-y-auto [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] [background:var(--ih-inset)] shadow-[var(--ih-shadow)] [scrollbar-width:thin] max-[640px]:flex max-[640px]:flex-col max-[640px]:overflow-x-hidden max-[640px]:overflow-y-auto max-[1120px]:grid-cols-[var(--arrangement-header-width)_minmax(0,_1fr)] arrangement__body"
          data-testid="arrangement-body"
        >
          <TrackHeaderColumn
            tracks={data.tracks}
            sharedRoutes={data.sharedRoutes}
            sources={data.sources}
            engine={data.engine}
            phase={recording.phase}
            ppq={data.ppq}
            bpm={data.transport?.bpm ?? 120}
            previews={recording.previews}
            busyTrackIds={recording.busyTrackIds}
            midiError={midiError}
            midiBusy={midiBusy}
            onReloadMidi={onReloadMidi}
            onSetMidiInput={onSetMidiInput}
            onRenameTrack={onRenameTrack}
            onSetTrackMute={onSetTrackMute}
            onSetTrackSolo={onSetTrackSolo}
            onPatchTrack={(trackId, patch) => {
              void recording.patchTrack(trackId, patch);
            }}
          />
          <TimelineViewport
            viewport={viewport}
            tracks={data.tracks}
            clipMap={data.clipMap}
            ppq={data.ppq}
            timeSignature={data.timeSignature}
            transport={data.transport}
            recording={data.recording}
            recordingPhase={recording.phase}
            recordingPreviews={recording.previews}
            snapEnabled={prefs.snapEnabled}
            snapTicks={data.snapTicks}
            selectedClipIds={editing.selectedIds}
            editingLocked={editingLocked}
            drag={editing.drag.drag}
            marquee={editing.marquee.marquee}
            audioAssets={data.audioAssets}
            peaks={arrangementPeaks}
            peakErrors={peakErrors}
            onClipPointerDown={editing.drag.beginMove}
            onTrimPointerDown={editing.drag.beginTrim}
            onClipContextMenu={commands.onClipContextMenu}
            onLanePointerDown={editing.marquee.beginLane}
            onLaneContextMenu={commands.onLaneContextMenu}
            onSelectClipKeyboard={editing.selection.selectOnly}
            onClipDoubleClick={onClipDoubleClick}
            onSeek={actions.seek}
            onLoopCommit={actions.commitLoop}
            onLoadPeaks={onLoadPeaks}
          />
          <ClipInspector
            selectedClips={editing.selectedClips}
            tracks={data.tracks}
            ppq={data.ppq}
            timeSignature={data.timeSignature}
            editingLocked={editingLocked}
            clipboardCount={clipboardCount}
            audioAssets={data.audioAssets}
            assetLengthFor={editing.assetLengthFor}
            onUpdateClip={onUpdateClip}
            onMoveClip={onMoveClip}
            onCopySelected={commands.copySelected}
            onPasteAtPlayhead={commands.pasteAtPlayhead}
            onDuplicateSelected={commands.duplicateSelected}
            onSplitSelected={commands.splitSelected}
            onDeleteSelected={commands.deleteSelected}
            onEditMidi={openMidiEditor}
            onEditAudio={openAudioEditor}
          />
        </div>
      )}

      {editorClip !== null ? (
        <MidiPianoRoll
          clip={editorClip}
          trackName={
            data.tracks.find((track) => track.id === editorClip.trackId)
              ?.name ?? editorClip.trackId
          }
          ppq={data.ppq}
          timeSignature={data.timeSignature}
          snapEnabled={prefs.snapEnabled}
          snapTicks={data.snapTicks}
          transport={data.transport}
          editingLocked={editingLocked}
          onReplaceNotes={onReplaceNotes}
          onQuantizeNotes={onQuantizeNotes}
          onUpdateClip={onUpdateClip}
          onSeek={actions.seek}
          onBlockedEdit={editing.handleBlockedEdit}
          onClose={() => {
            setMidiEditorOpen(false);
          }}
        />
      ) : null}

      {audioEditorClip !== null ? (
        <AudioWaveformEditor
          clip={audioEditorClip}
          trackName={
            data.tracks.find((track) => track.id === audioEditorClip.trackId)
              ?.name ?? audioEditorClip.trackId
          }
          asset={data.audioAssets.find(
            (asset) => asset.id === audioEditorClip.assetId,
          )}
          peaks={arrangementPeaks[audioEditorClip.assetId]}
          peakError={peakErrors[audioEditorClip.assetId] ?? ""}
          ppq={data.ppq}
          timeSignature={data.timeSignature}
          snapEnabled={prefs.snapEnabled}
          snapTicks={data.snapTicks}
          transport={data.transport}
          editingLocked={editingLocked}
          canUndo={data.canUndo}
          canRedo={data.canRedo}
          onUpdateClip={onUpdateClip}
          onLoadPeaks={onLoadPeaks}
          onSplitAtPlayhead={commands.splitSelected}
          onDuplicate={commands.duplicateSelected}
          onDelete={commands.deleteSelected}
          onUndo={actions.undo}
          onRedo={actions.redo}
          onSeek={actions.seek}
          onBlockedEdit={editing.handleBlockedEdit}
          onClose={() => {
            setAudioEditorOpen(false);
          }}
        />
      ) : null}

      {commands.menu !== null ? (
        <ClipContextMenu
          menu={commands.menu}
          selectedCount={editing.selectedClips.length}
          editingLocked={editingLocked}
          hasClipboard={editing.clipboard.clipboard !== null}
          clipMuted={commands.menuClip?.muted ?? null}
          onSplitAtPlayhead={commands.splitSelected}
          onDuplicate={commands.duplicateSelected}
          onCopy={commands.copySelected}
          onPasteHere={() => {
            const menu = commands.menu;

            if (menu !== null) commands.pasteHere(menu.tick, menu.trackId);
          }}
          onPasteAtPlayhead={commands.pasteAtPlayhead}
          onDelete={commands.deleteSelected}
          onToggleMute={() => {
            if (commands.menu?.clipId != null)
              commands.toggleMuteForClip(commands.menu.clipId);
          }}
          onClose={commands.closeMenu}
        />
      ) : null}
    </section>
  );
}
