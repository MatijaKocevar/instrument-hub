import type { ControlRecordingActionResponse } from "../../api/client";
import { ctx } from "../runtime/action-context";
import { failureToast } from "../utils/errors";
import { loadArrangement } from "./arrangement";

let _inFlight: Promise<boolean> | null = null;

export function startRecording(): Promise<boolean> {
  return run(() => ctx().api.startRecording(), "Could not start recording");
}

export function stopRecordingCore(): Promise<boolean> {
  if (_inFlight === null) {
    const current = ctx().getSnapshot().state;

    if (
      current !== null &&
      (current.recording?.active === true ||
        current.recording?.recording === true ||
        current.recording?.countingIn === true)
    ) {
      ctx().patch({
        state: {
          ...current,
          transport: {
            ...current.transport,
            playing: false,
            countingIn: false,
            recording: false,
          },
          recording: {
            ...current.recording,
            state: "finalizing",
            active: true,
            recording: false,
            countingIn: false,
            finalizing: true,
          },
        },
      });
    }
  }

  return run(() => ctx().api.stopRecording(), "Could not stop recording");
}

function run(
  request: () => Promise<ControlRecordingActionResponse>,
  title: string,
): Promise<boolean> {
  if (_inFlight !== null) return _inFlight;

  const task = (async (): Promise<boolean> => {
    try {
      const response = await request();
      const current = ctx().getSnapshot().state;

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

        ctx().patch({
          state: nextState,
          phase: "ready",
          updatedAt: ctx().now(),
        });
      }

      return true;
    } catch (error) {
      ctx().notify(failureToast(title, error, "recording-action"));
      await refreshState();
      return false;
    } finally {
      _inFlight = null;
    }
  })();

  _inFlight = task;

  return task;
}

async function refreshState(): Promise<void> {
  try {
    const incoming = await ctx().api.getState();
    const current = ctx().getSnapshot().state;

    if (
      current === null ||
      incoming.revision >= current.revision ||
      incoming.uptimeMs < current.uptimeMs
    )
      ctx().patch({
        state: incoming,
        phase: "ready",
        updatedAt: ctx().now(),
      });
  } catch {}
}

export async function stopRecording(): Promise<boolean> {
  const stopped = await stopRecordingCore();

  await loadArrangement();

  return stopped;
}
