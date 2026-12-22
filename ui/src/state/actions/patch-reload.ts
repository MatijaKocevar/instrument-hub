import { ctx } from "../runtime/action-context";
import { failureToast } from "../utils/errors";

export async function reloadInstrumentPlugin(slot: number): Promise<boolean> {
  ctx().patch({
    reloadBusy: true,
    reloadSlot: slot,
  });

  try {
    const state = await ctx().api.reloadPatch(slot);

    ctx().patch({
      phase: "ready",
      state,
      reloadBusy: false,
      reloadSlot: -1,
      editorBusy: false,
      error: null,
      failedAttempts: 0,
      updatedAt: ctx().now(),
    });

    ctx().notify({
      severity: "success",
      title: "Plug-in reloaded",
      key: `reload:${String(slot)}`,
    });

    return true;
  } catch (error) {
    ctx().patch({
      reloadBusy: false,
      reloadSlot: -1,
    });
    ctx().notify(
      failureToast(
        "Could not reload the plug-in",
        error,
        `reload:${String(slot)}`,
      ),
    );
    return false;
  }
}
