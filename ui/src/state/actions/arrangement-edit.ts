import type {
  ArrangementClipCreateInput,
  ArrangementClipDuplicateInput,
  ArrangementClipMoveInput,
  ArrangementClipPatch,
} from "../../api/arrangement";
import type {
  ControlArrangementMidiNote,
  ControlArrangementSnapshot,
} from "../../api/client";
import { ctx } from "../runtime/action-context";
import { failureToast } from "../utils/errors";

type OptimisticEdit =
  | {
      readonly kind: "update";
      readonly clipId: string;
      readonly patch: ArrangementClipPatch;
    }
  | {
      readonly kind: "move";
      readonly clipId: string;
      readonly move: ArrangementClipMoveInput;
    }
  | { readonly kind: "delete"; readonly clipIds: readonly string[] }
  | {
      readonly kind: "notes";
      readonly clipId: string;
      readonly notes: readonly ControlArrangementMidiNote[];
    };

interface PendingEdit {
  readonly id: number;
  readonly edit: OptimisticEdit;
}

function applyEdit(
  snapshot: ControlArrangementSnapshot,
  edit: OptimisticEdit,
): ControlArrangementSnapshot {
  if (edit.kind === "delete")
    return {
      ...snapshot,
      clips: snapshot.clips.filter((clip) => !edit.clipIds.includes(clip.id)),
    };

  if (edit.kind === "notes")
    return {
      ...snapshot,
      clips: snapshot.clips.map((clip) =>
        clip.id === edit.clipId && clip.type === "midi"
          ? { ...clip, notes: [...edit.notes] }
          : clip,
      ),
    };

  if (edit.kind === "move")
    return {
      ...snapshot,
      clips: snapshot.clips.map((clip) =>
        clip.id === edit.clipId
          ? ({
              ...clip,
              ...(edit.move.startTick !== undefined
                ? { startTick: edit.move.startTick }
                : {}),
              ...(edit.move.trackId !== undefined
                ? { trackId: edit.move.trackId }
                : {}),
            } as typeof clip)
          : clip,
      ),
    };

  return {
    ...snapshot,
    clips: snapshot.clips.map((clip) =>
      clip.id === edit.clipId
        ? ({ ...clip, ...edit.patch } as typeof clip)
        : clip,
    ),
  };
}

function applyPending(
  snapshot: ControlArrangementSnapshot,
  pending: readonly PendingEdit[],
): ControlArrangementSnapshot {
  return pending.reduce(
    (current, entry) => applyEdit(current, entry.edit),
    snapshot,
  );
}

export function applyPendingArrangementEdits(
  snapshot: ControlArrangementSnapshot,
): ControlArrangementSnapshot {
  return applyPending(snapshot, _pending);
}

let _pending: PendingEdit[] = [];

let _sequence = 0;

let _queue: Promise<unknown> = Promise.resolve();

export function moveArrangementClip(
  clipId: string,
  move: ArrangementClipMoveInput,
): Promise<boolean> {
  return run(
    { kind: "move", clipId, move },
    (revision) => ctx().api.moveArrangementClip(clipId, revision, move),
    "Could not move clip",
    "arrangement-clip-move",
  );
}

export function updateArrangementClip(
  clipId: string,
  patch: ArrangementClipPatch,
): Promise<boolean> {
  return run(
    { kind: "update", clipId, patch },
    (revision) => ctx().api.updateArrangementClip(clipId, revision, patch),
    "Could not update clip",
    "arrangement-clip-update",
  );
}

export function deleteArrangementClip(clipId: string): Promise<boolean> {
  return deleteArrangementClips([clipId]);
}

export function deleteArrangementClips(
  clipIds: readonly string[],
): Promise<boolean> {
  const ids = [...new Set(clipIds)];

  if (ids.length === 0) return Promise.resolve(false);

  return run(
    { kind: "delete", clipIds: ids },
    async (revision) => {
      let currentRevision = revision;
      let result: ControlArrangementSnapshot | null = null;

      for (const clipId of ids) {
        result = await ctx().api.deleteArrangementClip(clipId, currentRevision);
        currentRevision = result.revision;
      }

      if (result === null) throw new Error("No clips were deleted");

      return result;
    },
    "Could not delete clip",
    "arrangement-clip-delete",
  );
}

export function splitArrangementClip(
  clipId: string,
  splitTick: number,
): Promise<boolean> {
  return run(
    null,
    (revision) =>
      ctx().api.splitArrangementClip(clipId, revision, { splitTick }),
    "Could not split clip",
    "arrangement-clip-split",
  );
}

export function duplicateArrangementClip(
  clipId: string,
  duplicate: ArrangementClipDuplicateInput,
): Promise<boolean> {
  return run(
    null,
    (revision) =>
      ctx().api.duplicateArrangementClip(clipId, revision, duplicate),
    "Could not duplicate clip",
    "arrangement-clip-duplicate",
  );
}

export function replaceArrangementClipNotes(
  clipId: string,
  notes: readonly ControlArrangementMidiNote[],
): Promise<boolean> {
  return run(
    { kind: "notes", clipId, notes },
    (revision) =>
      ctx().api.replaceArrangementClipNotes(clipId, revision, notes),
    "Could not save note edits",
    "arrangement-notes",
  );
}

export function quantizeArrangementClipNotes(
  clipId: string,
  gridTicks: number,
  quantizeDurations: boolean,
): Promise<boolean> {
  return run(
    null,
    (revision) =>
      ctx().api.quantizeArrangementClipNotes(clipId, revision, {
        gridTicks,
        strength: 1,
        quantizeDurations,
      }),
    "Could not quantize notes",
    "arrangement-notes-quantize",
  );
}

export function createArrangementClip(
  clip: ArrangementClipCreateInput,
): Promise<boolean> {
  return run(
    null,
    (revision) => ctx().api.createArrangementClip(revision, clip),
    "Could not paste clip",
    "arrangement-clip-create",
  );
}

export function undoArrangement(): Promise<boolean> {
  return run(
    null,
    (revision) => ctx().api.undoArrangement(revision),
    "Could not undo",
    "arrangement-history",
  );
}

export function redoArrangement(): Promise<boolean> {
  return run(
    null,
    (revision) => ctx().api.redoArrangement(revision),
    "Could not redo",
    "arrangement-history",
  );
}

function run(
  optimistic: OptimisticEdit | null,
  execute: (revision: number) => Promise<ControlArrangementSnapshot>,
  title: string,
  key: string,
): Promise<boolean> {
  const current = ctx().getSnapshot().arrangement;

  if (current === null) return Promise.resolve(false);

  const projectKey = currentProjectKey();
  const pending: PendingEdit | null =
    optimistic === null ? null : { id: ++_sequence, edit: optimistic };

  if (pending !== null) {
    _pending = [..._pending, pending];
    ctx().patch({
      arrangement: applyEdit(current, pending.edit),
      arrangementError: null,
    });
  }

  const task = _queue.then(async (): Promise<boolean> => {
    if (currentProjectKey() !== projectKey) {
      removePending(pending);
      return false;
    }

    const snapshot = ctx().getSnapshot().arrangement;
    const revision =
      snapshot?.revision ?? ctx().getSnapshot().state?.arrangement?.revision;

    if (snapshot === null || revision === undefined) {
      removePending(pending);
      return false;
    }

    try {
      const result = await execute(revision);

      removePending(pending);

      if (currentProjectKey() !== projectKey) return false;

      ctx().patch({
        arrangement: applyPending(result, _pending),
        arrangementError: null,
      });
      return true;
    } catch (error) {
      removePending(pending);
      ctx().notify(failureToast(title, error, key));
      await reload();
      return false;
    }
  });

  _queue = task.then(
    () => undefined,
    () => undefined,
  );

  return task;
}

function removePending(pending: PendingEdit | null): void {
  if (pending === null) return;

  _pending = _pending.filter((entry) => entry.id !== pending.id);
}

async function reload(): Promise<void> {
  const projectAtStart = currentProjectKey();

  try {
    const fresh = await ctx().api.getArrangement();

    if (currentProjectKey() !== projectAtStart) return;

    ctx().patch({
      arrangement: applyPending(fresh, _pending),
      arrangementError: null,
    });
  } catch {}
}

function currentProjectKey(): string {
  return ctx().getSnapshot().state?.project?.path ?? "";
}
