import { formatStateSize } from "../../features/instrument";
import { ctx } from "../runtime/action-context";
import { failureToast } from "../utils/errors";

export async function savePatchSound(slot: number): Promise<boolean> {
  ctx().patch({ captureBusy: true });

  try {
    const capture = await ctx().api.capturePatchState(slot);

    ctx().patch({
      phase: "ready",
      captureBusy: false,
      error: null,
      failedAttempts: 0,
      updatedAt: ctx().now(),
    });

    ctx().notify({
      severity: "success",
      title: "Sound saved to patch",
      detail: formatStateSize(capture.sizeBytes),
      key: `capture:${String(slot)}`,
    });

    return true;
  } catch (error) {
    ctx().patch({ captureBusy: false });
    ctx().notify(
      failureToast(
        "Could not save the sound state",
        error,
        `capture:${String(slot)}`,
      ),
    );
    return false;
  }
}
