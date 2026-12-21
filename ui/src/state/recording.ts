import type { ControlRecordingActionResponse } from "../api/client";
import type { ActionContext } from "./actionContext";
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
          this.patch({
            state: {
              ...current,
              transport: response.transport,
              recording: response.recording,
            },
            phase: "ready",
            updatedAt: this.context.now(),
          });
        }

        return true;
      } catch (error) {
        this.notify(failureToast(title, error, "recording-action"));
        return false;
      } finally {
        this.inFlight = null;
      }
    })();

    this.inFlight = task;

    return task;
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
