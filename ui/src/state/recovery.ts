import type { ActionContext } from "./action-context";
import { failureToast, messageOf } from "./errors";

export class RecoveryActions {
  constructor(private readonly context: ActionContext) {}

  loadSpool = async (): Promise<boolean> => {
    this.patch({ spoolLoading: true });

    try {
      const spool = await this.context.api.getRecordingSpool();

      this.patch({ spool, spoolLoading: false, spoolError: null });
      return true;
    } catch (error) {
      this.patch({
        spoolLoading: false,
        spoolError: messageOf(error),
      });
      return false;
    }
  };

  recoverTake = (takeId: string): Promise<boolean> =>
    this.run(takeId, "recover");

  discardTake = (takeId: string): Promise<boolean> =>
    this.run(takeId, "discard");

  private run = async (
    takeId: string,
    action: "recover" | "discard",
  ): Promise<boolean> => {
    this.patch({ spoolBusyTakeId: takeId });

    try {
      const spool =
        action === "recover"
          ? await this.context.api.recoverRecordingTake(takeId)
          : await this.context.api.discardRecordingTake(takeId);
      const [stateResult, arrangementResult] = await Promise.allSettled([
        this.context.api.getState(),
        this.context.api.getArrangement(),
      ]);
      const current = this.snapshot.state;
      const project = this.snapshot.project;
      const nextState =
        stateResult.status === "fulfilled" ? stateResult.value : current;

      this.patch({
        spool,
        spoolBusyTakeId: null,
        spoolError: null,
        ...(nextState !== null
          ? {
              phase: "ready" as const,
              state: project !== null ? { ...nextState, project } : nextState,
              updatedAt: this.context.now(),
            }
          : {}),
        ...(arrangementResult.status === "fulfilled"
          ? { arrangement: arrangementResult.value }
          : {}),
      });

      this.notify({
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
      this.patch({ spoolBusyTakeId: null });
      const message = messageOf(error);

      this.patch({
        spoolError: message,
      });
      this.notify(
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
  };

  private notify(input: Parameters<ActionContext["notify"]>[0]): void {
    this.context.notify(input);
  }

  private patch(change: Parameters<ActionContext["patch"]>[0]): void {
    this.context.patch(change);
  }

  private get snapshot() {
    return this.context.getSnapshot();
  }
}
