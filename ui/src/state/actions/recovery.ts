import { ctx } from "../runtime/action-context";
import { failureToast, messageOf } from "../utils/errors";

export async function loadRecordingSpool(): Promise<boolean> {
  ctx().patch({ spoolLoading: true });

  try {
    const spool = await ctx().api.getRecordingSpool();

    ctx().patch({ spool, spoolLoading: false, spoolError: null });
    return true;
  } catch (error) {
    ctx().patch({
      spoolLoading: false,
      spoolError: messageOf(error),
    });
    return false;
  }
}

export function recoverRecordingTake(takeId: string): Promise<boolean> {
  return run(takeId, "recover");
}

export function discardRecordingTake(takeId: string): Promise<boolean> {
  return run(takeId, "discard");
}

async function run(
  takeId: string,
  action: "recover" | "discard",
): Promise<boolean> {
  ctx().patch({ spoolBusyTakeId: takeId });

  try {
    const spool =
      action === "recover"
        ? await ctx().api.recoverRecordingTake(takeId)
        : await ctx().api.discardRecordingTake(takeId);
    const [stateResult, arrangementResult] = await Promise.allSettled([
      ctx().api.getState(),
      ctx().api.getArrangement(),
    ]);
    const current = ctx().getSnapshot().state;
    const project = ctx().getSnapshot().project;
    const nextState =
      stateResult.status === "fulfilled" ? stateResult.value : current;

    ctx().patch({
      spool,
      spoolBusyTakeId: null,
      spoolError: null,
      ...(nextState !== null
        ? {
            phase: "ready" as const,
            state: project !== null ? { ...nextState, project } : nextState,
            updatedAt: ctx().now(),
          }
        : {}),
      ...(arrangementResult.status === "fulfilled"
        ? { arrangement: arrangementResult.value }
        : {}),
    });

    ctx().notify({
      severity: "success",
      title:
        action === "recover"
          ? "Recording restored to arrangement"
          : "Recording take discarded",
      detail: takeId,
      key: "recording-recovery",
    });
    return true;
  } catch (error) {
    ctx().patch({ spoolBusyTakeId: null });
    const message = messageOf(error);

    ctx().patch({
      spoolError: message,
    });
    ctx().notify(
      failureToast(
        action === "recover"
          ? "Could not restore recording"
          : "Could not discard recording",
        error,
        "recording-recovery",
      ),
    );
    return false;
  }
}
