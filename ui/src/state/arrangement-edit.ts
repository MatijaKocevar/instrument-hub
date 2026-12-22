import type {
  ArrangementClipCreateInput,
  ArrangementClipDuplicateInput,
  ArrangementClipMoveInput,
  ArrangementClipPatch,
} from "../api/arrangement";
import type {
  ControlArrangementMidiNote,
  ControlArrangementSnapshot,
} from "../api/client";
import type { ActionContext } from "./action-context";
import { failureToast } from "./errors";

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
  | { readonly kind: "delete"; readonly clipId: string }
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
      clips: snapshot.clips.filter((clip) => clip.id !== edit.clipId),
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

export class ArrangementEditActions {
  private pending: PendingEdit[] = [];
  private sequence = 0;
  private queue: Promise<unknown> = Promise.resolve();

  constructor(private readonly context: ActionContext) {}

  moveClip = (
    clipId: string,
    move: ArrangementClipMoveInput,
  ): Promise<boolean> =>
    this.run(
      { kind: "move", clipId, move },
      (revision) =>
        this.context.api.moveArrangementClip(clipId, revision, move),
      "Could not move clip",
      "arrangement-clip-move",
    );

  updateClip = (
    clipId: string,
    patch: ArrangementClipPatch,
  ): Promise<boolean> =>
    this.run(
      { kind: "update", clipId, patch },
      (revision) =>
        this.context.api.updateArrangementClip(clipId, revision, patch),
      "Could not update clip",
      "arrangement-clip-update",
    );

  deleteClip = (clipId: string): Promise<boolean> =>
    this.run(
      { kind: "delete", clipId },
      (revision) => this.context.api.deleteArrangementClip(clipId, revision),
      "Could not delete clip",
      "arrangement-clip-delete",
    );

  splitClip = (clipId: string, splitTick: number): Promise<boolean> =>
    this.run(
      null,
      (revision) =>
        this.context.api.splitArrangementClip(clipId, revision, { splitTick }),
      "Could not split clip",
      "arrangement-clip-split",
    );

  duplicateClip = (
    clipId: string,
    duplicate: ArrangementClipDuplicateInput,
  ): Promise<boolean> =>
    this.run(
      null,
      (revision) =>
        this.context.api.duplicateArrangementClip(clipId, revision, duplicate),
      "Could not duplicate clip",
      "arrangement-clip-duplicate",
    );

  replaceNotes = (
    clipId: string,
    notes: readonly ControlArrangementMidiNote[],
  ): Promise<boolean> =>
    this.run(
      { kind: "notes", clipId, notes },
      (revision) =>
        this.context.api.replaceArrangementClipNotes(clipId, revision, notes),
      "Could not save note edits",
      "arrangement-notes",
    );

  quantizeNotes = (
    clipId: string,
    gridTicks: number,
    quantizeDurations: boolean,
  ): Promise<boolean> =>
    this.run(
      null,
      (revision) =>
        this.context.api.quantizeArrangementClipNotes(clipId, revision, {
          gridTicks,
          strength: 1,
          quantizeDurations,
        }),
      "Could not quantize notes",
      "arrangement-notes-quantize",
    );

  createClip = (clip: ArrangementClipCreateInput): Promise<boolean> =>
    this.run(
      null,
      (revision) => this.context.api.createArrangementClip(revision, clip),
      "Could not paste clip",
      "arrangement-clip-create",
    );

  undo = (): Promise<boolean> =>
    this.run(
      null,
      (revision) => this.context.api.undoArrangement(revision),
      "Could not undo",
      "arrangement-history",
    );

  redo = (): Promise<boolean> =>
    this.run(
      null,
      (revision) => this.context.api.redoArrangement(revision),
      "Could not redo",
      "arrangement-history",
    );

  private run(
    optimistic: OptimisticEdit | null,
    execute: (revision: number) => Promise<ControlArrangementSnapshot>,
    title: string,
    key: string,
  ): Promise<boolean> {
    const current = this.snapshot.arrangement;

    if (current === null) return Promise.resolve(false);

    const projectKey = this.projectKey();
    const pending: PendingEdit | null =
      optimistic === null ? null : { id: ++this.sequence, edit: optimistic };

    if (pending !== null) {
      this.pending = [...this.pending, pending];
      this.patch({
        arrangement: applyEdit(current, pending.edit),
        arrangementError: null,
      });
    }

    const task = this.queue.then(async (): Promise<boolean> => {
      if (this.projectKey() !== projectKey) {
        this.removePending(pending);
        return false;
      }

      const snapshot = this.snapshot.arrangement;
      const revision =
        snapshot?.revision ?? this.snapshot.state?.arrangement?.revision;

      if (snapshot === null || revision === undefined) {
        this.removePending(pending);
        return false;
      }

      try {
        const result = await execute(revision);

        this.removePending(pending);

        if (this.projectKey() !== projectKey) return false;

        this.patch({
          arrangement: applyPending(result, this.pending),
          arrangementError: null,
        });
        return true;
      } catch (error) {
        this.removePending(pending);
        this.notify(failureToast(title, error, key));
        await this.reload();
        return false;
      }
    });

    this.queue = task.then(
      () => undefined,
      () => undefined,
    );

    return task;
  }

  private removePending(pending: PendingEdit | null): void {
    if (pending === null) return;

    this.pending = this.pending.filter((entry) => entry.id !== pending.id);
  }

  private async reload(): Promise<void> {
    const projectAtStart = this.projectKey();

    try {
      const fresh = await this.context.api.getArrangement();

      if (this.projectKey() !== projectAtStart) return;

      this.patch({
        arrangement: applyPending(fresh, this.pending),
        arrangementError: null,
      });
    } catch {}
  }

  private projectKey(): string {
    return this.snapshot.state?.project?.path ?? "";
  }

  private notify(input: Parameters<ActionContext["notify"]>[0]): void {
    this.context.notify(input);
  }

  private get snapshot() {
    return this.context.getSnapshot();
  }

  private patch(change: Parameters<ActionContext["patch"]>[0]): void {
    this.context.patch(change);
  }
}
