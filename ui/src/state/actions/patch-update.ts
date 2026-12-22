import type { ControlPatchUpdate, ControlState } from "../../api/client";
import { ctx } from "../runtime/action-context";
import { failureToast } from "../utils/errors";
import { withPatchUpdate } from "../utils/patch-model";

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

let _patchSequence = 0;

let _pending: PendingPatch[] = [];

export async function updatePatch(
  slot: number,
  patch: ControlPatchUpdate,
): Promise<boolean> {
  const previous = ctx().getSnapshot().state;

  if (previous === null) return false;

  const pending: PendingPatch = { id: ++_patchSequence, slot, patch };

  _pending = [..._pending, pending];
  ctx().patch({ state: applyPending(previous, [pending]) });

  try {
    const state = await ctx().api.updatePatch(slot, patch);

    removePending(pending);
    const current = ctx().getSnapshot().state;

    if (
      current === null ||
      state.revision >= current.revision ||
      state.uptimeMs < current.uptimeMs
    )
      ctx().patch({
        phase: "ready",
        state: applyPending(state, _pending),
        failedAttempts: 0,
        updatedAt: ctx().now(),
      });

    return true;
  } catch (error) {
    removePending(pending);
    await restore();
    ctx().notify(
      failureToast("Could not update patch", error, `patch:${String(slot)}`),
    );
    return false;
  }
}

export function preservePendingPatchUpdate(state: ControlState): ControlState {
  return applyPending(state, _pending);
}

function removePending(pending: PendingPatch): void {
  _pending = _pending.filter((entry) => entry.id !== pending.id);
}

async function restore(): Promise<void> {
  try {
    const state = await ctx().api.getState();
    const current = ctx().getSnapshot().state;

    if (
      current === null ||
      state.revision >= current.revision ||
      state.uptimeMs < current.uptimeMs
    )
      ctx().patch({
        state: applyPending(state, _pending),
        phase: "ready",
        updatedAt: ctx().now(),
      });
  } catch {}
}
