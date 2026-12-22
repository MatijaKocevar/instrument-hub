import type {
  WakeLockControllerOptions,
  WakeLockSentinelLike,
  WakeLockStatus,
} from "../types/wake-lock-types";

export interface WakeLockController {
  start(): Promise<WakeLockStatus>;
  release(): Promise<void>;
  visibilityChanged(visible?: boolean): Promise<WakeLockStatus>;
}

export function createWakeLockController(
  options: WakeLockControllerOptions = {},
): WakeLockController {
  const navigatorLike = options.navigator ?? null;
  const onStatus = options.onStatus;
  let sentinel: WakeLockSentinelLike | null = null;
  let statusValue: WakeLockStatus = "idle";
  let started = false;
  let requesting: Promise<WakeLockStatus> | null = null;

  const set = (status: WakeLockStatus): void => {
    if (statusValue === status) return;

    statusValue = status;
    onStatus?.(status);
  };

  const acquire = (): Promise<WakeLockStatus> => {
    if (!started) return Promise.resolve(statusValue);

    const api = navigatorLike?.wakeLock;

    if (api === undefined) {
      set("unavailable");
      return Promise.resolve("unavailable");
    }

    if (sentinel !== null && !sentinel.released) {
      set("active");
      return Promise.resolve("active");
    }

    if (requesting !== null) return requesting;

    set("requesting");

    requesting = Promise.resolve()
      .then(() => api.request("screen"))
      .then((nextSentinel) => {
        sentinel = nextSentinel;

        nextSentinel.addEventListener?.("release", () => {
          if (sentinel === nextSentinel) sentinel = null;

          if (started) set("idle");
        });

        set("active");
        return "active" as const;
      })
      .catch(() => {
        sentinel = null;
        set("denied");
        return "denied" as const;
      })
      .finally(() => {
        requesting = null;
      });

    return requesting;
  };

  return {
    start(): Promise<WakeLockStatus> {
      started = true;

      return acquire();
    },
    async release(): Promise<void> {
      started = false;

      const current = sentinel;
      sentinel = null;
      set("idle");

      if (current !== null && !current.released) {
        try {
          await current.release();
        } catch {}
      }
    },
    visibilityChanged(visible = true): Promise<WakeLockStatus> {
      if (!started) return Promise.resolve(statusValue);

      if (!visible) {
        const current = sentinel;
        sentinel = null;
        set("idle");

        if (current !== null && !current.released)
          void current.release().catch(() => {});

        return Promise.resolve("idle");
      }

      return acquire();
    },
  };
}
