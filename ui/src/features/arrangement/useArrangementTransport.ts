import { useCallback, useState } from "react";

import type {
  ControlRecordingState,
  ControlTransport,
  ControlTransportPatch,
} from "../../api/client";
import type { ArrangementEngineSummary } from "./arrangementTypes";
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
}: ArrangementTransportOptions) {
  const [recordBusy, setRecordBusy] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const recordingActive =
    recording?.active === true || transport?.recording === true;
  const finalizing = recording?.state === "finalizing";

  const togglePlay = useCallback((): void => {
    if (transport === null) return;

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
  }, [engine, onUpdateTransport, transport]);

  const rewind = useCallback((): void => {
    if (transport === null) return;

    void onUpdateTransport({ playing: false, ppq: 0 });
  }, [onUpdateTransport, transport]);

  const toggleLoop = useCallback((): void => {
    if (transport === null) return;

    void onUpdateTransport({ loop: { enabled: !transport.loop.enabled } });
  }, [onUpdateTransport, transport]);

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

  const seek = useCallback(
    (tick: number): void => {
      void onUpdateTransport({ ppq: Math.max(0, tick) / Math.max(1, ppq) });
    },
    [onUpdateTransport, ppq],
  );

  const commitLoop = useCallback(
    (range: LoopRange): void => {
      void onUpdateTransport({
        loop: { startTick: range.startTick, endTick: range.endTick },
      });
    },
    [onUpdateTransport],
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
  });

  return {
    recordBusy,
    recordingActive,
    shortcutsOpen,
    toggleShortcuts,
    togglePlay,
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
