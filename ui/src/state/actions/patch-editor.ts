import type { ControlPatchEditor } from "../../api/client";
import { ctx } from "../runtime/action-context";
import { failureToast } from "../utils/errors";
import { withEditorOpen } from "../utils/patch-model";

export function openInstrumentEditor(slot: number): Promise<boolean> {
  return runEditor(slot, "Could not open the plug-in editor", (slotToOpen) =>
    ctx().api.openPatchEditor(slotToOpen),
  );
}

export function closeInstrumentEditor(slot: number): Promise<boolean> {
  return runEditor(slot, "Could not close the plug-in editor", (slotToClose) =>
    ctx().api.closePatchEditor(slotToClose),
  );
}

async function runEditor(
  slot: number,
  failureTitle: string,
  request: (slot: number) => Promise<ControlPatchEditor>,
): Promise<boolean> {
  ctx().patch({ editorBusy: true });

  try {
    const result = await request(slot);
    const current = ctx().getSnapshot().state;

    ctx().patch({
      phase: "ready",
      state:
        current === null ? null : withEditorOpen(current, slot, result.open),
      editorBusy: false,
      error: null,
      failedAttempts: 0,
      updatedAt: ctx().now(),
    });

    return true;
  } catch (error) {
    ctx().patch({ editorBusy: false });
    ctx().notify(failureToast(failureTitle, error, `editor:${String(slot)}`));
    return false;
  }
}
