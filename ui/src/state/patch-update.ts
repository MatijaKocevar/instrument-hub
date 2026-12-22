import type { ControlPatchUpdate, ControlState } from "../api/client";
import type { ActionContext } from "./action-context";
import { failureToast } from "./errors";
import { withPatchUpdate } from "./patch-model";

interface PendingPatch {
  readonly id: number;
  readonly slot: number;
  readonly patch: ControlPatchUpdate;
}

function applyPending(
  state: ControlState,
  pending: readonly PendingPatch[],
): ControlState {
  return pending.reduce(
    (current, entry) => withPatchUpdate(current, entry.slot, entry.patch),
    state,
  );
}

export class PatchUpdateActions {
  private patchSequence = 0;
  private pending: PendingPatch[] = [];

  constructor(private readonly context: ActionContext) {}

  updatePatch = async (
    slot: number,
    patch: ControlPatchUpdate,
  ): Promise<boolean> => {
    const previous = this.snapshot.state;

    if (previous === null) return false;

    const pending: PendingPatch = { id: ++this.patchSequence, slot, patch };

    this.pending = [...this.pending, pending];
    this.patch({ state: applyPending(previous, [pending]) });

    try {
      const state = await this.context.api.updatePatch(slot, patch);

      this.removePending(pending);
      const current = this.snapshot.state;

      if (
        current === null ||
        state.revision >= current.revision ||
        state.uptimeMs < current.uptimeMs
      )
        this.patch({
          phase: "ready",
          state: applyPending(state, this.pending),
          failedAttempts: 0,
          updatedAt: this.context.now(),
        });

      return true;
    } catch (error) {
      this.removePending(pending);
      await this.restore();
      this.notify(
        failureToast("Could not update patch", error, `patch:${String(slot)}`),
      );
      return false;
    }
  };

  preservePending = (state: ControlState): ControlState =>
    applyPending(state, this.pending);

  private removePending(pending: PendingPatch): void {
    this.pending = this.pending.filter((entry) => entry.id !== pending.id);
  }

  private async restore(): Promise<void> {
    try {
      const state = await this.context.api.getState();
      const current = this.snapshot.state;

      if (
        current === null ||
        state.revision >= current.revision ||
        state.uptimeMs < current.uptimeMs
      )
        this.patch({
          state: applyPending(state, this.pending),
          phase: "ready",
          updatedAt: this.context.now(),
        });
    } catch {}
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
