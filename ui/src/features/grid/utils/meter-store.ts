import {
  EMPTY_METERS,
  parseMeterFrame,
  type MeterSnapshot,
  type MeterSlotReading,
  type MeterTransportReading,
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

function localNow(): number {
  if (
    typeof performance !== "undefined" &&
    typeof performance.now === "function"
  )
    return performance.now();

  return Date.now();
}

export function createMeterStore(options: MeterStoreOptions): MeterStore {
  const listeners = new Set<() => void>();
  let snapshot: MeterSnapshot = EMPTY_METERS;
  let clockOffsetMs: number | null = null;
  let offsetFrames = 0;
  let lastSequence = 0;

  const patch = (change: Partial<MeterSnapshot>): void => {
    snapshot = { ...snapshot, ...change };

    for (const listener of listeners) listener();
  };

  const ingest = (value: unknown): boolean => {
    const receivedAt = localNow();
    const frame = parseMeterFrame(value);

    if (frame === null) return false;
    if (frame.sequence <= lastSequence) return false;

    lastSequence = frame.sequence;

    const observed = receivedAt - frame.timestampMs;

    if (clockOffsetMs === null) {
      clockOffsetMs = observed;
      offsetFrames = 1;
    } else if (offsetFrames < 30) {
      clockOffsetMs = Math.min(clockOffsetMs, observed);
      offsetFrames += 1;
    } else if (observed < clockOffsetMs) {
      clockOffsetMs = Math.max(observed, clockOffsetMs - 0.05);
    }

    let transport: MeterTransportReading | null = null;

    if (frame.transport !== null) {
      transport = {
        ...frame.transport,
        anchorTimeMs: frame.timestampMs + clockOffsetMs,
      };
    }

    const slots: Record<number, MeterSlotReading> = {};

    for (const reading of frame.slots) slots[reading.slot] = reading;

    patch({
      sequence: frame.sequence,
      timestampMs: frame.timestampMs,
      masterPeak: frame.masterPeak,
      slots,
      transport,
    });

    return true;
  };

  const meterTransport = createMeterTransport({
    url: options.url,
    socketFactory: options.socketFactory ?? defaultSocketFactory,
    reconnectBaseMs: options.reconnectBaseMs ?? 250,
    reconnectMaxMs: options.reconnectMaxMs ?? 5000,
    onOpen: () => {
      clockOffsetMs = null;
      offsetFrames = 0;
      lastSequence = 0;
      patch({ connected: true });
    },
    onMessage: (data) => {
      ingest(data);
    },
    onDisconnect: () => {
      clockOffsetMs = null;
      offsetFrames = 0;
      lastSequence = 0;
      patch({
        connected: false,
        slots: {},
        masterPeak: 0,
        transport: null,
      });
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
      clockOffsetMs = null;
      offsetFrames = 0;
      lastSequence = 0;
      meterTransport.start();
    },
    stop(): void {
      clockOffsetMs = null;
      offsetFrames = 0;
      lastSequence = 0;
      meterTransport.stop();

      if (snapshot !== EMPTY_METERS)
        patch({
          connected: false,
          slots: {},
          masterPeak: 0,
          transport: null,
        });
    },
  };
}
