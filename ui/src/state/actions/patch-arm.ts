import type { ControlState } from "../../api/client";
import { ctx } from "../runtime/action-context";
import { failureToast } from "../utils/errors";
import { withArmedSlot } from "../utils/patch-model";

let _armSequence = 0;

let _armInFlight = 0;

export async function armSlot(
  slot: number | null,
  report = true,
): Promise<boolean> {
  const target = slot === null ? -1 : slot;
  const previous = ctx().getSnapshot().state;

  if (previous !== null && target >= previous.slots.length) return false;

  const sequence = _armSequence + 1;
  _armSequence = sequence;
  _armInFlight += 1;

  if (previous !== null)
    ctx().patch({ state: withArmedSlot(previous, target) });

  try {
    const state = await ctx().api.armSlot(slot);

    if (sequence === _armSequence) {
      ctx().patch({
        phase: "ready",
        state,
        failedAttempts: 0,
        updatedAt: ctx().now(),
      });
    }

    return true;
  } catch (error) {
    if (sequence === _armSequence) {
      ctx().patch({
        ...(previous === null ? {} : { state: previous }),
      });
    }

    if (report)
      ctx().notify(failureToast("Could not arm slot", error, "arm-slot"));

    return false;
  } finally {
    _armInFlight -= 1;
  }
}

export function preservePendingArm(state: ControlState): ControlState {
  const current = ctx().getSnapshot().state;

  return _armInFlight > 0 && current !== null
    ? withArmedSlot(state, current.armedSlot)
    : state;
}
