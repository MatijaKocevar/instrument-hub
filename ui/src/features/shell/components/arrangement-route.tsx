import { useEffect } from "react";
import type { ReactElement } from "react";

import { projectStatusOf } from "../../../state/utils/project-status";
import { ArrangementPage } from "../../arrangement";
import type { ShellData } from "../hooks/use-shell-data";
import * as actions from "../../../state/actions";

export function ArrangementRoute({
  shell,
}: {
  readonly shell: ShellData;
}): ReactElement {
  const { app, state } = shell;
  const revision = state?.arrangement?.revision ?? null;
  const clipCount = state?.arrangement?.clipCount ?? null;
  const projectPath = state?.project?.path ?? "";
  const recoverableTakes = state?.recording?.recoverableTakes ?? 0;

  useEffect(() => {
    if (revision === null) return;

    void actions.loadArrangement();
  }, [clipCount, projectPath, revision]);

  useEffect(() => {
    void actions.loadRecordingSpool();
  }, [projectPath, recoverableTakes]);

  useEffect(() => {
    const onFocus = (): void => {
      void actions.loadArrangement();
    };

    window.addEventListener("focus", onFocus);

    return () => {
      window.removeEventListener("focus", onFocus);
    };
  }, []);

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
      onRecoverTake={(takeId) => actions.recoverRecordingTake(takeId)}
      onDiscardTake={(takeId) => actions.discardRecordingTake(takeId)}
      onReloadSpool={() => {
        void actions.loadRecordingSpool();
      }}
      onRetry={() => {
        void actions.enterArrangement();
      }}
      onReloadMidi={() => {
        void actions.loadMidi();
      }}
      onSetMidiInput={(index, midiInput) =>
        actions.setTrackMidiInput(index, midiInput)
      }
      onRenameTrack={(index, name) => {
        void actions.renameTrack(index, name);
      }}
      onSetTrackMute={(slot, muted) => {
        void actions.updatePatch(slot, { mute: muted });
      }}
      onSetTrackSolo={(slot, solo) => {
        void actions.updatePatch(slot, { solo });
      }}
      onLoadPeaks={(assetId, force) => {
        void actions.loadArrangementPeaks(assetId, force === true);
      }}
      onUpdateTransport={(patch) => actions.updateTransport(patch)}
      onPatchTrack={(trackId, patch) =>
        actions.patchArrangementTrack(trackId, patch)
      }
      onSetSnapTicks={(snapTicks) => actions.setArrangementSnapTicks(snapTicks)}
      onUndo={() => actions.undoArrangement()}
      onRedo={() => actions.redoArrangement()}
      onStartRecording={() => actions.startRecording()}
      onStopRecording={() => actions.stopRecording()}
      onMoveClip={(clipId, move) => actions.moveArrangementClip(clipId, move)}
      onUpdateClip={(clipId, patch) =>
        actions.updateArrangementClip(clipId, patch)
      }
      onDeleteClip={(clipId) => actions.deleteArrangementClip(clipId)}
      onSplitClip={(clipId, splitTick) =>
        actions.splitArrangementClip(clipId, splitTick)
      }
      onDuplicateClip={(clipId, duplicate) =>
        actions.duplicateArrangementClip(clipId, duplicate)
      }
      onCreateClip={(clip) => actions.createArrangementClip(clip)}
      onReplaceNotes={(clipId, notes) =>
        actions.replaceArrangementClipNotes(clipId, notes)
      }
      onQuantizeNotes={(clipId, gridTicks, quantizeDurations) =>
        actions.quantizeArrangementClipNotes(
          clipId,
          gridTicks,
          quantizeDurations,
        )
      }
    />
  );
}
