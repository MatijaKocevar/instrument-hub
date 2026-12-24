import { ctx } from "../runtime/action-context";
import { failureToast } from "../utils/errors";
import { loadArrangement } from "./arrangement";
import { loadFxChain } from "./fx";
import { loadMasterFxChain } from "./master-fx";

const PAGE_ID = "tracks";

let _inFlight: Promise<boolean> | null = null;

export async function restartInstruments(): Promise<boolean> {
  if (_inFlight !== null) return _inFlight;

  const request = run();
  _inFlight = request;

  try {
    return await request;
  } finally {
    if (_inFlight === request) _inFlight = null;
  }
}

async function run(): Promise<boolean> {
  ctx().patch({ instrumentsBusy: true });

  try {
    const state = await ctx().api.restartPage(PAGE_ID);
    const snapshot = ctx().getSnapshot();
    const project = snapshot.project;

    ctx().patch({
      phase: "ready",
      state: project !== null ? { ...state, project } : state,
      instrumentsBusy: false,
      error: null,
      failedAttempts: 0,
      fxCache: {},
      updatedAt: ctx().now(),
    });

    ctx().notify({
      severity: "success",
      title: "Instruments restarted",
      key: "instruments-restart",
    });

    const reloads: Promise<unknown>[] = [loadArrangement()];

    if (snapshot.fxSlot >= 0)
      reloads.push(loadFxChain(snapshot.fxSlot, { force: true }));

    if (snapshot.masterFxChain !== null)
      reloads.push(loadMasterFxChain({ force: true }));

    await Promise.allSettled(reloads);
    return true;
  } catch (error) {
    ctx().patch({ instrumentsBusy: false });
    ctx().notify(
      failureToast(
        "Could not restart instruments",
        error,
        "instruments-restart",
      ),
    );
    return false;
  }
}
