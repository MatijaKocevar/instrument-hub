import type { ActionContext } from "./actionContext";
import { failureToast, messageOf } from "./errors";

export class ArrangementActions {
  private loadInFlight: Promise<boolean> | null = null;
  private activeInFlight: Promise<boolean> | null = null;
  private activeTarget: boolean | null = null;
  private readonly peakRequests = new Set<string>();

  constructor(private readonly context: ActionContext) {}

  loadArrangement = async (): Promise<boolean> => {
    if (this.loadInFlight !== null) return this.loadInFlight;

    const firstLoad = this.snapshot.arrangement === null;

    if (firstLoad)
      this.patch({ arrangementLoading: true, arrangementError: null });

    const request = (async (): Promise<boolean> => {
      try {
        const arrangement = await this.context.api.getArrangement();

        this.patch({
          arrangement,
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
    }
  };

  enterArrangement = async (): Promise<boolean> => {
    const loaded = await this.loadArrangement();

    if (this.snapshot.state?.arrangement?.active === true) return loaded;

    const activated = await this.setActive(true);

    return loaded && activated;
  };

  setSnapTicks = async (snapTicks: number): Promise<boolean> => {
    const previous = this.snapshot.arrangement;
    const revision =
      previous?.revision ?? this.snapshot.state?.arrangement?.revision;

    if (previous === null || revision === undefined) return false;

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

    if (state.arrangement?.active !== true) return true;

    return this.setActive(false, false);
  };

  loadArrangementPeaks = async (assetId: string): Promise<void> => {
    if (
      assetId.length === 0 ||
      this.snapshot.arrangementPeaks[assetId] !== undefined ||
      this.peakRequests.has(assetId)
    )
      return;

    this.peakRequests.add(assetId);

    try {
      const asset = await this.context.api.getRecordingAsset(assetId);

      this.patch({
        arrangementPeaks: {
          ...this.snapshot.arrangementPeaks,
          [assetId]: asset.peaks,
        },
      });
    } catch {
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

        this.patch({
          phase: "ready",
          state,
          arrangementError: null,
          failedAttempts: 0,
          updatedAt: this.context.now(),
        });
        return true;
      } catch (error) {
        const detail = messageOf(error);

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
