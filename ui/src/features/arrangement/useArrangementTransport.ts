import { useCallback, useState } from "react";

import type {
  ControlRecordingState,
  ControlTransport,
  ControlTransportPatch,
} from "../../api/client";
import type { ArrangementEngineSummary } from "./arrangementTypes";
import { recordingPhaseOf } from "./recordingModel";
import type { LoopRange } from "./transport/transportModel";
import type { ArrangementPrefs } from "./useArrangementPrefs";
import { useArrangementShortcuts } from "./useArrangementShortcuts";
import type { TimelineViewportModel } from "./useTimelineViewport";

interface ArrangementTransportOptions {
  readonly transport: ControlTransport | null;
  readonly recording: ControlRecordingState | null;
  readonly engine: ArrangementEngineSummary;
  readonly ppq: number;
  readonly viewport: TimelineViewportModel;
  readonly prefs: ArrangementPrefs;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  readonly onUpdateTransport: (
    patch: ControlTransportPatch,
  ) => Promise<boolean>;
  readonly onUndo: () => Promise<boolean>;
  readonly onRedo: () => Promise<boolean>;
  readonly onStartRecording: () => Promise<boolean>;
  readonly onStopRecording: () => Promise<boolean>;
  readonly editingLocked: boolean;
  readonly hasSelection: boolean;
  readonly onDeleteSelection: () => void;
  readonly onDuplicateSelection: () => void;
  readonly onCopySelection: () => void;
  readonly onPaste: () => void;
  readonly onSplitSelection: () => void;
  readonly onCancelInteraction: () => boolean;
  readonly onBlockedEdit: () => void;
}

export function useArrangementTransport({
  transport,
  recording,
  engine,
  ppq,
  viewport,
  prefs,
  canUndo,
  canRedo,
  onUpdateTransport,
  onUndo,
  onRedo,
  onStartRecording,
  onStopRecording,
  editingLocked,
  hasSelection,
  onDeleteSelection,
  onDuplicateSelection,
  onCopySelection,
  onPaste,
  onSplitSelection,
  onCancelInteraction,
  onBlockedEdit,
}: ArrangementTransportOptions) {
  const [recordBusy, setRecordBusy] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const phase = recordingPhaseOf(recording, transport);
  const recordingActive =
    phase === "count-in" || phase === "recording" || phase === "finalizing";
  const finalizing = phase === "finalizing";

  const toggleRecord = useCallback((): void => {
    if (transport === null || recordBusy || finalizing) return;

    setRecordBusy(true);

    const action = recordingActive ? onStopRecording() : onStartRecording();

    void action.finally(() => {
      setRecordBusy(false);
    });
  }, [
    finalizing,
    onStartRecording,
    onStopRecording,
    recordBusy,
    recordingActive,
    transport,
  ]);

  const togglePlay = useCallback((): void => {
    if (transport === null || recordBusy || finalizing) return;

    if (recordingActive) {
      toggleRecord();
      return;
    }

    if (transport.playing || transport.countingIn) {
      void onUpdateTransport({ playing: false });
      return;
    }

    const engineReady =
      engine.active &&
      engine.ready &&
      engine.state !== "error" &&
      engine.state !== "warming";

    if (engineReady) void onUpdateTransport({ playing: true });
  }, [
    engine,
    finalizing,
    onUpdateTransport,
    recordBusy,
    recordingActive,
    toggleRecord,
    transport,
  ]);

  const stop = useCallback((): void => {
    if (transport === null || recordBusy || finalizing) return;

    if (recordingActive) {
      toggleRecord();
      return;
    }

    void onUpdateTransport({ playing: false });
  }, [
    finalizing,
    onUpdateTransport,
    recordBusy,
    recordingActive,
    toggleRecord,
    transport,
  ]);

  const rewind = useCallback((): void => {
    if (transport === null || recordBusy || finalizing || recordingActive)
      return;

    void onUpdateTransport({ playing: false, ppq: 0 });
  }, [finalizing, onUpdateTransport, recordBusy, recordingActive, transport]);

  const toggleLoop = useCallback((): void => {
    if (transport === null || recordBusy || finalizing || recordingActive)
      return;

    void onUpdateTransport({ loop: { enabled: !transport.loop.enabled } });
  }, [finalizing, onUpdateTransport, recordBusy, recordingActive, transport]);

  const seek = useCallback(
    (tick: number): void => {
      if (recordingActive || finalizing) return;

      void onUpdateTransport({ ppq: Math.max(0, tick) / Math.max(1, ppq) });
    },
    [finalizing, onUpdateTransport, ppq, recordingActive],
  );

  const commitLoop = useCallback(
    (range: LoopRange): void => {
      if (recordingActive || finalizing) return;

      void onUpdateTransport({
        loop: { startTick: range.startTick, endTick: range.endTick },
      });
    },
    [finalizing, onUpdateTransport, recordingActive],
  );

  const toggleShortcuts = useCallback((): void => {
    setShortcutsOpen((open) => !open);
  }, []);

  useArrangementShortcuts({
    transportPresent: transport !== null,
    shortcutsOpen,
    viewport,
    onTogglePlay: togglePlay,
    onRewind: rewind,
    onToggleRecord: toggleRecord,
    onToggleLoop: toggleLoop,
    onToggleSnap: prefs.toggleSnap,
    onToggleFollow: prefs.toggleFollow,
    onToggleShortcuts: toggleShortcuts,
    onUndo: () => {
      void onUndo();
    },
    onRedo: () => {
      void onRedo();
    },
    canUndo,
    canRedo,
    editingLocked,
    hasSelection,
    onDeleteSelection,
    onDuplicateSelection,
    onCopySelection,
    onPaste,
    onSplitSelection,
    onCancelInteraction,
    onBlockedEdit,
  });

  return {
    recordBusy,
    recordingActive,
    phase,
    shortcutsOpen,
    toggleShortcuts,
    togglePlay,
    stop,
    rewind,
    toggleLoop,
    toggleRecord,
    seek,
    commitLoop,
    undo: () => {
      void onUndo();
    },
    redo: () => {
      void onRedo();
    },
  };
}
