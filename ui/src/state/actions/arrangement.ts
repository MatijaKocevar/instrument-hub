import type { ArrangementTrackPatch } from "../../api/arrangement";
import type { ControlArrangementSnapshot } from "../../api/client";
import { clampSnapTicks } from "../../features/arrangement";
import { ctx } from "../runtime/action-context";
import { applyPendingArrangementEdits } from "./arrangement-edit";
import { failureToast, messageOf } from "../utils/errors";

interface PendingTrackPatch {
  readonly id: number;
  readonly trackId: string;
  readonly patch: ArrangementTrackPatch;
  readonly projectKey: string;
}

function applyTrackPatches(
  snapshot: ControlArrangementSnapshot,
  pending: readonly PendingTrackPatch[],
  projectKey: string,
): ControlArrangementSnapshot {
  const matching = pending.filter((entry) => entry.projectKey === projectKey);

  if (matching.length === 0) return snapshot;

  const byTrack = new Map<string, ArrangementTrackPatch>();

  for (const entry of matching) {
    const merged = byTrack.get(entry.trackId) ?? {};

    byTrack.set(entry.trackId, { ...merged, ...entry.patch });
  }

  return {
    ...snapshot,
    tracks: snapshot.tracks.map((track) => {
      const patch = byTrack.get(track.id);

      if (patch === undefined) return track;

      return {
        ...track,
        ...(patch.armed !== undefined ? { armed: patch.armed } : {}),
        ...(patch.monitored !== undefined
          ? { monitored: patch.monitored }
          : {}),
        ...(patch.recordMode !== undefined
          ? { recordMode: patch.recordMode }
          : {}),
        ...(patch.overdub !== undefined ? { overdub: patch.overdub } : {}),
      };
    }),
  };
}

let _loadInFlight: Promise<boolean> | null = null;

let _activeInFlight: Promise<boolean> | null = null;

let _activeTarget: boolean | null = null;

let _activeError: string | null = null;

const _peakRequests = new Set<string>();

let _pendingTrackPatches: PendingTrackPatch[] = [];

let _trackPatchSequence = 0;

let _trackPatchQueue: Promise<unknown> = Promise.resolve();

export async function loadArrangement(): Promise<boolean> {
  if (_loadInFlight !== null) return _loadInFlight;

  const firstLoad = ctx().getSnapshot().arrangement === null;
  const projectAtStart = currentProjectKey();

  if (firstLoad)
    ctx().patch({ arrangementLoading: true, arrangementError: null });

  let stale = false;
  const request = (async (): Promise<boolean> => {
    try {
      const arrangement = await ctx().api.getArrangement();

      if (currentProjectKey() !== projectAtStart) {
        stale = true;
        return false;
      }

      const current = ctx().getSnapshot().arrangement;
      const accepted =
        current === null || arrangement.revision >= current.revision
          ? arrangement
          : current;

      ctx().patch({
        arrangement: applyTrackPatches(
          applyPendingArrangementEdits(accepted),
          _pendingTrackPatches,
          projectAtStart,
        ),
        arrangementLoading: false,
        arrangementError: null,
      });
      return true;
    } catch (error) {
      ctx().patch({
        arrangementLoading: false,
        arrangementError: messageOf(error),
      });
      return false;
    }
  })();

  _loadInFlight = request;

  try {
    return await request;
  } finally {
    _loadInFlight = null;

    if (stale) void loadArrangement();
  }
}

export function patchArrangementTrack(
  trackId: string,
  patch: ArrangementTrackPatch,
): Promise<boolean> {
  const current = ctx().getSnapshot().arrangement;

  if (current === null) return Promise.resolve(false);

  const projectKey = currentProjectKey();
  const pending: PendingTrackPatch = {
    id: ++_trackPatchSequence,
    trackId,
    patch,
    projectKey,
  };

  _pendingTrackPatches = [..._pendingTrackPatches, pending];
  ctx().patch({
    arrangement: applyTrackPatches(current, [pending], projectKey),
  });

  const execute = async (): Promise<boolean> => {
    if (currentProjectKey() !== projectKey) {
      removePendingTrackPatch(pending);
      return false;
    }

    const snapshot = ctx().getSnapshot().arrangement;
    const revision =
      snapshot?.revision ?? ctx().getSnapshot().state?.arrangement?.revision;

    if (snapshot === null || revision === undefined) {
      removePendingTrackPatch(pending);
      return false;
    }

    try {
      const result = await ctx().api.patchArrangementTrack(
        trackId,
        revision,
        patch,
      );

      removePendingTrackPatch(pending);

      if (currentProjectKey() !== projectKey) return false;

      ctx().patch({
        arrangement: applyTrackPatches(
          result,
          _pendingTrackPatches,
          projectKey,
        ),
        arrangementError: null,
      });
      return true;
    } catch (error) {
      removePendingTrackPatch(pending);
      ctx().notify(
        failureToast(
          "Could not update track recording",
          error,
          "arrangement-track",
        ),
      );
      await reloadArrangement();
      return false;
    }
  };

  const task = _trackPatchQueue.then(execute, execute);

  _trackPatchQueue = task.then(
    () => undefined,
    () => undefined,
  );

  return task;
}

function removePendingTrackPatch(pending: PendingTrackPatch): void {
  _pendingTrackPatches = _pendingTrackPatches.filter(
    (entry) => entry.id !== pending.id,
  );
}

async function reloadArrangement(): Promise<void> {
  const projectAtStart = currentProjectKey();

  try {
    const arrangement = await ctx().api.getArrangement();

    if (currentProjectKey() !== projectAtStart) return;

    const current = ctx().getSnapshot().arrangement;
    const accepted =
      current === null || arrangement.revision >= current.revision
        ? arrangement
        : current;

    ctx().patch({
      arrangement: applyTrackPatches(
        accepted,
        _pendingTrackPatches,
        projectAtStart,
      ),
      arrangementError: null,
    });
  } catch {}
}

function currentProjectKey(): string {
  return ctx().getSnapshot().state?.project?.path ?? "";
}

export async function enterArrangement(): Promise<boolean> {
  const loaded = await loadArrangement();

  if (ctx().getSnapshot().state?.arrangement?.active === true) return loaded;

  const activated = await setActive(true);

  return loaded && activated;
}

export async function setArrangementSnapTicks(
  rawSnapTicks: number,
): Promise<boolean> {
  const previous = ctx().getSnapshot().arrangement;
  const revision =
    previous?.revision ?? ctx().getSnapshot().state?.arrangement?.revision;

  if (previous === null || revision === undefined) return false;

  const snapTicks = clampSnapTicks(rawSnapTicks);

  if (previous.settings.snapTicks === snapTicks) return true;

  ctx().patch({
    arrangement: {
      ...previous,
      settings: { ...previous.settings, snapTicks },
    },
  });

  try {
    const arrangement = await ctx().api.patchArrangement(revision, {
      snapTicks,
    });

    ctx().patch({ arrangement, arrangementError: null });
    return true;
  } catch (error) {
    ctx().patch({ arrangement: previous });
    ctx().notify(
      failureToast("Could not change snap grid", error, "arrangement-snap"),
    );
    void loadArrangement();
    return false;
  }
}

export async function undoArrangementHistory(): Promise<boolean> {
  return history("undo");
}

export async function redoArrangementHistory(): Promise<boolean> {
  return history("redo");
}

async function history(kind: "undo" | "redo"): Promise<boolean> {
  const previous = ctx().getSnapshot().arrangement;
  const revision =
    previous?.revision ?? ctx().getSnapshot().state?.arrangement?.revision;

  if (previous === null || revision === undefined) return false;

  try {
    const arrangement =
      kind === "undo"
        ? await ctx().api.undoArrangement(revision)
        : await ctx().api.redoArrangement(revision);

    ctx().patch({ arrangement, arrangementError: null });
    return true;
  } catch (error) {
    ctx().notify(
      failureToast(
        kind === "undo" ? "Could not undo" : "Could not redo",
        error,
        "arrangement-history",
      ),
    );
    void loadArrangement();
    return false;
  }
}

export async function leaveArrangementIfSafe(): Promise<boolean> {
  const state = ctx().getSnapshot().state;

  if (state === null) return false;

  const recording = state.recording?.active === true;

  if (state.transport.playing || state.transport.recording || recording)
    return false;

  if (_activeInFlight !== null) {
    await _activeInFlight;
    return leaveArrangementIfSafe();
  }

  if (state.arrangement?.active !== true) return true;

  return setActive(false, false);
}

export async function loadArrangementPeaks(
  assetId: string,
  force = false,
): Promise<void> {
  if (
    assetId.length === 0 ||
    (!force && ctx().getSnapshot().arrangementPeaks[assetId] !== undefined) ||
    _peakRequests.has(assetId)
  )
    return;

  _peakRequests.add(assetId);

  const clearPeakError = (): Readonly<Record<string, string>> => {
    const next = { ...ctx().getSnapshot().arrangementPeakErrors };

    delete next[assetId];

    return next;
  };

  if (force) ctx().patch({ arrangementPeakErrors: clearPeakError() });

  try {
    const asset = await ctx().api.getRecordingAsset(assetId);

    ctx().patch({
      arrangementPeaks: {
        ...ctx().getSnapshot().arrangementPeaks,
        [assetId]: asset.peaks,
      },
      arrangementPeakErrors: clearPeakError(),
    });
  } catch (error) {
    ctx().patch({
      arrangementPeakErrors: {
        ...ctx().getSnapshot().arrangementPeakErrors,
        [assetId]: messageOf(error),
      },
    });
  } finally {
    _peakRequests.delete(assetId);
  }
}

function setActive(active: boolean, report = true): Promise<boolean> {
  if (_activeInFlight !== null) {
    if (_activeTarget === active) return _activeInFlight;

    return _activeInFlight.then(() => setActive(active, report));
  }

  const request = (async (): Promise<boolean> => {
    try {
      const state = await ctx().api.setArrangementActive(active);
      const clearError =
        _activeError !== null &&
        ctx().getSnapshot().arrangementError === _activeError;

      _activeError = null;
      ctx().patch({
        phase: "ready",
        state,
        ...(clearError ? { arrangementError: null } : {}),
        failedAttempts: 0,
        updatedAt: ctx().now(),
      });
      return true;
    } catch (error) {
      const detail = messageOf(error);

      _activeError = detail;
      ctx().patch({ arrangementError: detail });

      if (report)
        ctx().notify(
          failureToast(
            active
              ? "Could not activate arrangement mode"
              : "Could not deactivate arrangement mode",
            error,
            "arrangement-active",
          ),
        );
      return false;
    } finally {
      _activeInFlight = null;
      _activeTarget = null;
    }
  })();

  _activeInFlight = request;
  _activeTarget = active;

  return request;
}
