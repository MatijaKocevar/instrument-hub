import type { MeterStore } from "../../grid";

export interface RemoteLinkSnapshot {
  readonly connected: boolean;
  readonly everConnected: boolean;
  readonly lastLiveAt: number | null;
  readonly failures: number;
}

export const INITIAL_LINK: RemoteLinkSnapshot = {
  connected: false,
  everConnected: false,
  lastLiveAt: null,
  failures: 0,
};

export interface MeterLinkOptions {
  now?: () => number;
}

export interface MeterLink {
  getSnapshot(): RemoteLinkSnapshot;
  subscribe(listener: () => void): () => void;
  start(): void;
  stop(): void;
}

function sameLink(a: RemoteLinkSnapshot, b: RemoteLinkSnapshot): boolean {
  return (
    a.connected === b.connected &&
    a.everConnected === b.everConnected &&
    a.lastLiveAt === b.lastLiveAt &&
    a.failures === b.failures
  );
}

export function linkPhase(link: RemoteLinkSnapshot | null): string {
  if (link === null) return "unknown";

  if (link.connected) return "live";

  return link.everConnected ? "lost" : "connecting";
}

export function createMeterLink(
  meters: MeterStore,
  options: MeterLinkOptions = {},
): MeterLink {
  const now = options.now ?? (() => Date.now());
  const listeners = new Set<() => void>();
  let snapshot: RemoteLinkSnapshot = INITIAL_LINK;
  let unsubscribe: (() => void) | null = null;
  let lastLiveAt: number | null = null;
  let wasConnected = false;

  const publish = (next: RemoteLinkSnapshot): void => {
    if (sameLink(snapshot, next)) return;

    snapshot = next;

    for (const listener of listeners) listener();
  };

  const sync = (): void => {
    const metersSnapshot = meters.getSnapshot();

    if (metersSnapshot.connected) lastLiveAt = now();

    const failures = metersSnapshot.connected
      ? 0
      : wasConnected
        ? snapshot.failures + 1
        : snapshot.failures;

    wasConnected = metersSnapshot.connected;

    publish({
      connected: metersSnapshot.connected,
      everConnected: snapshot.everConnected || metersSnapshot.connected,
      lastLiveAt,
      failures,
    });
  };

  return {
    getSnapshot(): RemoteLinkSnapshot {
      return snapshot;
    },
    subscribe(listener: () => void): () => void {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
    start(): void {
      if (unsubscribe !== null) return;

      unsubscribe = meters.subscribe(sync);
      sync();
      meters.start();
    },
    stop(): void {
      unsubscribe?.();
      unsubscribe = null;

      meters.stop();

      lastLiveAt = null;
      wasConnected = false;
      publish(INITIAL_LINK);
    },
  };
}
