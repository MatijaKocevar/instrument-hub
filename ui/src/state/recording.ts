import type { ControlRecordingActionResponse } from "../api/client";
import type { ActionContext } from "./action-context";
import { failureToast } from "./errors";

export class RecordingActions {
  private inFlight: Promise<boolean> | null = null;

  constructor(private readonly context: ActionContext) {}

  start = (): Promise<boolean> =>
    this.run(
      () => this.context.api.startRecording(),
      "Could not start recording",
    );

  stop = (): Promise<boolean> =>
    this.run(
      () => this.context.api.stopRecording(),
      "Could not stop recording",
    );

  private run(
    request: () => Promise<ControlRecordingActionResponse>,
    title: string,
  ): Promise<boolean> {
    if (this.inFlight !== null) return this.inFlight;

    const task = (async (): Promise<boolean> => {
      try {
        const response = await request();
        const current = this.snapshot.state;

        if (current !== null) {
          const nextState = {
            ...current,
            transport: response.transport,
            recording: response.recording,
          };

          if (current.arrangement !== undefined) {
            nextState.arrangement = {
              ...current.arrangement,
              revision: response.arrangement.revision,
              canUndo: response.arrangement.canUndo,
              canRedo: response.arrangement.canRedo,
              clipCount: response.arrangement.clipCount,
            };
          }

          this.patch({
            state: nextState,
            phase: "ready",
            updatedAt: this.context.now(),
          });
        }

        return true;
      } catch (error) {
        this.notify(failureToast(title, error, "recording-action"));
        await this.refreshState();
        return false;
      } finally {
        this.inFlight = null;
      }
    })();

    this.inFlight = task;

    return task;
  }

  private async refreshState(): Promise<void> {
    try {
      const incoming = await this.context.api.getState();
      const current = this.snapshot.state;

      if (
        current === null ||
        incoming.revision >= current.revision ||
        incoming.uptimeMs < current.uptimeMs
      )
        this.patch({
          state: incoming,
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
