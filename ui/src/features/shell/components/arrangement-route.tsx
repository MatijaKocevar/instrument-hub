import { useEffect } from "react";
import type { ReactElement } from "react";

import { projectStatusOf } from "../../../state/project-status";
import { ArrangementPage } from "../../arrangement";
import type { ShellData } from "../hooks/use-shell-data";

export function ArrangementRoute({
  shell,
}: {
  readonly shell: ShellData;
}): ReactElement {
  const { app, state, store } = shell;
  const revision = state?.arrangement?.revision ?? null;
  const clipCount = state?.arrangement?.clipCount ?? null;
  const projectPath = state?.project?.path ?? "";
  const recoverableTakes = state?.recording?.recoverableTakes ?? 0;

  useEffect(() => {
    if (revision === null) return;

    void store.loadArrangement();
  }, [clipCount, projectPath, revision, store]);

  useEffect(() => {
    void store.loadRecordingSpool();
  }, [projectPath, recoverableTakes, store]);

  useEffect(() => {
    const onFocus = (): void => {
      void store.loadArrangement();
    };

    window.addEventListener("focus", onFocus);

    return () => {
      window.removeEventListener("focus", onFocus);
    };
  }, [store]);

  const project = projectStatusOf(state, app.projectBusy);

  return (
    <ArrangementPage
      state={state}
      connectionPhase={app.phase}
      live={app.live}
      project={project}
      midi={app.midi}
      midiError={app.midiError}
      midiBusy={app.midiBusy}
      arrangement={app.arrangement}
      arrangementLoading={app.arrangementLoading}
      arrangementError={app.arrangementError}
      arrangementPeaks={app.arrangementPeaks}
      arrangementPeakErrors={app.arrangementPeakErrors}
      spool={app.spool}
      spoolLoading={app.spoolLoading}
      spoolError={app.spoolError}
      spoolBusyTakeId={app.spoolBusyTakeId}
      onRecoverTake={(takeId) => store.recoverRecordingTake(takeId)}
      onDiscardTake={(takeId) => store.discardRecordingTake(takeId)}
      onReloadSpool={() => {
        void store.loadRecordingSpool();
      }}
      onRetry={() => {
        void store.enterArrangement();
      }}
      onReloadMidi={() => {
        void store.loadMidi();
      }}
      onSetMidiInput={(index, midiInput) =>
        store.setTrackMidiInput(index, midiInput)
      }
      onRenameTrack={(index, name) => {
        void store.renameTrack(index, name);
      }}
      onSetTrackMute={(slot, muted) => {
        void store.updatePatch(slot, { mute: muted });
      }}
      onSetTrackSolo={(slot, solo) => {
        void store.updatePatch(slot, { solo });
      }}
      onLoadPeaks={(assetId, force) => {
        void store.loadArrangementPeaks(assetId, force === true);
      }}
      onUpdateTransport={(patch) => store.updateTransport(patch)}
      onPatchTrack={(trackId, patch) =>
        store.patchArrangementTrack(trackId, patch)
      }
      onSetSnapTicks={(snapTicks) => store.setArrangementSnapTicks(snapTicks)}
      onUndo={() => store.undoArrangement()}
      onRedo={() => store.redoArrangement()}
      onStartRecording={() => store.startRecording()}
      onStopRecording={() => store.stopRecording()}
      onMoveClip={(clipId, move) => store.moveArrangementClip(clipId, move)}
      onUpdateClip={(clipId, patch) =>
        store.updateArrangementClip(clipId, patch)
      }
      onDeleteClip={(clipId) => store.deleteArrangementClip(clipId)}
      onSplitClip={(clipId, splitTick) =>
        store.splitArrangementClip(clipId, splitTick)
      }
      onDuplicateClip={(clipId, duplicate) =>
        store.duplicateArrangementClip(clipId, duplicate)
      }
      onCreateClip={(clip) => store.createArrangementClip(clip)}
      onReplaceNotes={(clipId, notes) =>
        store.replaceArrangementClipNotes(clipId, notes)
      }
      onQuantizeNotes={(clipId, gridTicks, quantizeDurations) =>
        store.quantizeArrangementClipNotes(clipId, gridTicks, quantizeDurations)
      }
    />
  );
}
