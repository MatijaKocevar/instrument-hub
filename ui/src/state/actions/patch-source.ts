import type { ControlPatchSourceRequest } from "../../api/client";
import { ctx } from "../runtime/action-context";
import { failureToast } from "../utils/errors";
import { loadFxChain } from "./fx";

export async function changeInstrumentSource(
  slot: number,
  source: ControlPatchSourceRequest,
): Promise<boolean> {
  ctx().patch({ sourceBusy: true });

  try {
    const state = await ctx().api.changePatchSource(slot, source);

    ctx().patch({
      phase: "ready",
      state,
      sourceBusy: false,
      reloadBusy: false,
      reloadSlot: -1,
      captureBusy: false,
      failedAttempts: 0,
      updatedAt: ctx().now(),
    });

    await loadFxChain(slot, { force: true });
    return true;
  } catch (error) {
    ctx().patch({ sourceBusy: false });
    ctx().notify(
      failureToast(
        "Could not change the instrument source",
        error,
        `source:${String(slot)}`,
      ),
    );
    return false;
  }
}
