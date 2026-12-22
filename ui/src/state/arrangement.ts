import type { ArrangementTrackPatch } from "../api/arrangement";
import type { ControlArrangementSnapshot } from "../api/client";
import { clampSnapTicks } from "../features/arrangement/timelineModel";
import type { ActionContext } from "./actionContext";
import { failureToast, messageOf } from "./errors";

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
        ...(patch.recordMode !== undefined
          ? { recordMode: patch.recordMode }
          : {}),
        ...(patch.overdub !== undefined ? { overdub: patch.overdub } : {}),
      };
    }),
  };
}

export class ArrangementActions {
  private loadInFlight: Promise<boolean> | null = null;
  private activeInFlight: Promise<boolean> | null = null;
  private activeTarget: boolean | null = null;
  private activeError: string | null = null;
  private readonly peakRequests = new Set<string>();
  private pendingTrackPatches: PendingTrackPatch[] = [];
  private trackPatchSequence = 0;
  private trackPatchQueue: Promise<unknown> = Promise.resolve();

  constructor(private readonly context: ActionContext) {}

  loadArrangement = async (): Promise<boolean> => {
    if (this.loadInFlight !== null) return this.loadInFlight;

    const firstLoad = this.snapshot.arrangement === null;
    const projectAtStart = this.projectKey();

    if (firstLoad)
      this.patch({ arrangementLoading: true, arrangementError: null });

    let stale = false;
    const request = (async (): Promise<boolean> => {
      try {
        const arrangement = await this.context.api.getArrangement();

        if (this.projectKey() !== projectAtStart) {
          stale = true;
          return false;
        }

        const current = this.snapshot.arrangement;
        const accepted =
          current === null || arrangement.revision >= current.revision
            ? arrangement
            : current;

        this.patch({
          arrangement: applyTrackPatches(
            accepted,
            this.pendingTrackPatches,
            projectAtStart,
          ),
          arrangementLoading: false,
          arrangementError: null,
        });
        return true;
      } catch (error) {
        this.patch({
          arrangementLoading: false,
          arrangementError: messageOf(error),
        });
        return false;
      }
    })();

    this.loadInFlight = request;

    try {
      return await request;
    } finally {
      this.loadInFlight = null;

      if (stale) void this.loadArrangement();
    }
  };

  patchTrack = (
    trackId: string,
    patch: ArrangementTrackPatch,
  ): Promise<boolean> => {
    const current = this.snapshot.arrangement;

    if (current === null) return Promise.resolve(false);

    const projectKey = this.projectKey();
    const pending: PendingTrackPatch = {
      id: ++this.trackPatchSequence,
      trackId,
      patch,
      projectKey,
    };

    this.pendingTrackPatches = [...this.pendingTrackPatches, pending];
    this.patch({
      arrangement: applyTrackPatches(current, [pending], projectKey),
    });

    const execute = async (): Promise<boolean> => {
      if (this.projectKey() !== projectKey) {
        this.removePendingTrackPatch(pending);
        return false;
      }

      const snapshot = this.snapshot.arrangement;
      const revision =
        snapshot?.revision ?? this.snapshot.state?.arrangement?.revision;

      if (snapshot === null || revision === undefined) {
        this.removePendingTrackPatch(pending);
        return false;
      }

      try {
        const result = await this.context.api.patchArrangementTrack(
          trackId,
          revision,
          patch,
        );

        this.removePendingTrackPatch(pending);

        if (this.projectKey() !== projectKey) return false;

        this.patch({
          arrangement: applyTrackPatches(
            result,
            this.pendingTrackPatches,
            projectKey,
          ),
          arrangementError: null,
        });
        return true;
      } catch (error) {
        this.removePendingTrackPatch(pending);
        this.notify(
          failureToast(
            "Could not update track recording",
            error,
            "arrangement-track",
          ),
        );
        await this.reloadArrangement();
        return false;
      }
    };

    const task = this.trackPatchQueue.then(execute, execute);

    this.trackPatchQueue = task.then(
      () => undefined,
      () => undefined,
    );

    return task;
  };

  private removePendingTrackPatch(pending: PendingTrackPatch): void {
    this.pendingTrackPatches = this.pendingTrackPatches.filter(
      (entry) => entry.id !== pending.id,
    );
  }

  private async reloadArrangement(): Promise<void> {
    const projectAtStart = this.projectKey();

    try {
      const arrangement = await this.context.api.getArrangement();

      if (this.projectKey() !== projectAtStart) return;

      const current = this.snapshot.arrangement;
      const accepted =
        current === null || arrangement.revision >= current.revision
          ? arrangement
          : current;

      this.patch({
        arrangement: applyTrackPatches(
          accepted,
          this.pendingTrackPatches,
          projectAtStart,
        ),
        arrangementError: null,
      });
    } catch {}
  }

  private projectKey(): string {
    return this.snapshot.state?.project?.path ?? "";
  }

  enterArrangement = async (): Promise<boolean> => {
    const loaded = await this.loadArrangement();

    if (this.snapshot.state?.arrangement?.active === true) return loaded;

    const activated = await this.setActive(true);

    return loaded && activated;
  };

  setSnapTicks = async (rawSnapTicks: number): Promise<boolean> => {
    const previous = this.snapshot.arrangement;
    const revision =
      previous?.revision ?? this.snapshot.state?.arrangement?.revision;

    if (previous === null || revision === undefined) return false;

    const snapTicks = clampSnapTicks(rawSnapTicks);

    if (previous.settings.snapTicks === snapTicks) return true;

    this.patch({
      arrangement: {
        ...previous,
        settings: { ...previous.settings, snapTicks },
      },
    });

    try {
      const arrangement = await this.context.api.patchArrangement(revision, {
        snapTicks,
      });

      this.patch({ arrangement, arrangementError: null });
      return true;
    } catch (error) {
      this.patch({ arrangement: previous });
      this.notify(
        failureToast("Could not change snap grid", error, "arrangement-snap"),
      );
      void this.loadArrangement();
      return false;
    }
  };

  undo = async (): Promise<boolean> => this.history("undo");

  redo = async (): Promise<boolean> => this.history("redo");

  private history = async (kind: "undo" | "redo"): Promise<boolean> => {
    const previous = this.snapshot.arrangement;
    const revision =
      previous?.revision ?? this.snapshot.state?.arrangement?.revision;

    if (previous === null || revision === undefined) return false;

    try {
      const arrangement =
        kind === "undo"
          ? await this.context.api.undoArrangement(revision)
          : await this.context.api.redoArrangement(revision);

      this.patch({ arrangement, arrangementError: null });
      return true;
    } catch (error) {
      this.notify(
        failureToast(
          kind === "undo" ? "Could not undo" : "Could not redo",
          error,
          "arrangement-history",
        ),
      );
      void this.loadArrangement();
      return false;
    }
  };

  leaveArrangementIfSafe = async (): Promise<boolean> => {
    const state = this.snapshot.state;

    if (state === null) return false;

    const recording = state.recording?.active === true;

    if (state.transport.playing || state.transport.recording || recording)
      return false;

    if (this.activeInFlight !== null) {
      await this.activeInFlight;
      return this.leaveArrangementIfSafe();
    }

    if (state.arrangement?.active !== true) return true;

    return this.setActive(false, false);
  };

  loadArrangementPeaks = async (
    assetId: string,
    force = false,
  ): Promise<void> => {
    if (
      assetId.length === 0 ||
      (!force && this.snapshot.arrangementPeaks[assetId] !== undefined) ||
      this.peakRequests.has(assetId)
    )
      return;

    this.peakRequests.add(assetId);

    const clearPeakError = (): Readonly<Record<string, string>> => {
      const next = { ...this.snapshot.arrangementPeakErrors };

      delete next[assetId];

      return next;
    };

    if (force) this.patch({ arrangementPeakErrors: clearPeakError() });

    try {
      const asset = await this.context.api.getRecordingAsset(assetId);

      this.patch({
        arrangementPeaks: {
          ...this.snapshot.arrangementPeaks,
          [assetId]: asset.peaks,
        },
        arrangementPeakErrors: clearPeakError(),
      });
    } catch (error) {
      this.patch({
        arrangementPeakErrors: {
          ...this.snapshot.arrangementPeakErrors,
          [assetId]: messageOf(error),
        },
      });
    } finally {
      this.peakRequests.delete(assetId);
    }
  };

  private setActive(active: boolean, report = true): Promise<boolean> {
    if (this.activeInFlight !== null) {
      if (this.activeTarget === active) return this.activeInFlight;

      return this.activeInFlight.then(() => this.setActive(active, report));
    }

    const request = (async (): Promise<boolean> => {
      try {
        const state = await this.context.api.setArrangementActive(active);
        const clearError =
          this.activeError !== null &&
          this.snapshot.arrangementError === this.activeError;

        this.activeError = null;
        this.patch({
          phase: "ready",
          state,
          ...(clearError ? { arrangementError: null } : {}),
          failedAttempts: 0,
          updatedAt: this.context.now(),
        });
        return true;
      } catch (error) {
        const detail = messageOf(error);

        this.activeError = detail;
        this.patch({ arrangementError: detail });

        if (report)
          this.notify(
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
        this.activeInFlight = null;
        this.activeTarget = null;
      }
    })();

    this.activeInFlight = request;
    this.activeTarget = active;

    return request;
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
