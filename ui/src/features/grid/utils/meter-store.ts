import {
  EMPTY_METERS,
  parseMeterFrame,
  type MeterSnapshot,
  type MeterSlotReading,
} from "./meter-frame";
import { defaultSocketFactory, type MeterSocketFactory } from "./meter-socket";
import { createMeterTransport } from "./meter-transport";

export interface MeterStoreOptions {
  url: string;
  socketFactory?: MeterSocketFactory;
  reconnectBaseMs?: number;
  reconnectMaxMs?: number;
}

export interface MeterStore {
  getSnapshot(): MeterSnapshot;
  subscribe(listener: () => void): () => void;
  start(): void;
  stop(): void;
}

export function createMeterStore(options: MeterStoreOptions): MeterStore {
  const listeners = new Set<() => void>();
  let snapshot: MeterSnapshot = EMPTY_METERS;

  const patch = (change: Partial<MeterSnapshot>): void => {
    snapshot = { ...snapshot, ...change };

    for (const listener of listeners) listener();
  };

  const ingest = (value: unknown): boolean => {
    const frame = parseMeterFrame(value);

    if (frame === null) return false;

    const slots: Record<number, MeterSlotReading> = {};

    for (const reading of frame.slots) slots[reading.slot] = reading;

    patch({
      sequence: frame.sequence,
      timestampMs: frame.timestampMs,
      masterPeak: frame.masterPeak,
      slots,
    });

    return true;
  };

  const transport = createMeterTransport({
    url: options.url,
    socketFactory: options.socketFactory ?? defaultSocketFactory,
    reconnectBaseMs: options.reconnectBaseMs ?? 250,
    reconnectMaxMs: options.reconnectMaxMs ?? 5000,
    onOpen: () => {
      patch({ connected: true });
    },
    onMessage: (data) => {
      ingest(data);
    },
    onDisconnect: () => {
      patch({ connected: false, slots: {}, masterPeak: 0 });
    },
  });

  return {
    getSnapshot(): MeterSnapshot {
      return snapshot;
    },
    subscribe(listener: () => void): () => void {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
    start(): void {
      transport.start();
    },
    stop(): void {
      transport.stop();

      if (snapshot !== EMPTY_METERS)
        patch({ connected: false, slots: {}, masterPeak: 0 });
    },
  };
}
