import { describeMidiData } from "./web-midi";

export interface MidiTelemetrySnapshot {
  readonly count: number;
  readonly lastEvent: string;
}

const INITIAL: MidiTelemetrySnapshot = { count: 0, lastEvent: "—" };

export interface MidiTelemetry {
  getSnapshot(): MidiTelemetrySnapshot;
  subscribe(listener: () => void): () => void;
  record(data: Uint8Array): void;
  reset(lastEvent: string): void;
}

export function createMidiTelemetry(): MidiTelemetry {
  let snapshot: MidiTelemetrySnapshot = INITIAL;
  const listeners = new Set<() => void>();

  const publish = (next: MidiTelemetrySnapshot): void => {
    snapshot = next;

    for (const listener of listeners) listener();
  };

  return {
    getSnapshot(): MidiTelemetrySnapshot {
      return snapshot;
    },
    subscribe(listener: () => void): () => void {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
    record(data: Uint8Array): void {
      publish({
        count: snapshot.count + 1,
        lastEvent: describeMidiData(data),
      });
    },
    reset(lastEvent: string): void {
      publish({ count: 0, lastEvent });
    },
  };
}
