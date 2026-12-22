import type { ControlState } from "../../api/client";
import type { StateSocketFactory } from "./state-socket";
import { parseStatePushFrame } from "./state-frame";
import {
  configureStateTransport,
  startStateTransport,
  stopStateTransport,
} from "./state-transport";
import { stateEventsUrlFor } from "./state-url";

export interface StateSyncOptions {
  readonly baseUrl: string;
  readonly socketFactory: StateSocketFactory;
  readonly reconnectBaseMs: number;
  readonly reconnectMaxMs: number;
  readonly currentState: () => ControlState | null;
  readonly applyState: (state: ControlState) => void;
  readonly onLiveChange: (live: boolean) => void;
  readonly onAuxiliaryChange: () => void;
}

let options: StateSyncOptions | null = null;

export function configureStateSync(next: StateSyncOptions): void {
  options = next;
  configureStateTransport({
    url: stateEventsUrlFor(next.baseUrl),
    socketFactory: next.socketFactory,
    reconnectBaseMs: next.reconnectBaseMs,
    reconnectMaxMs: next.reconnectMaxMs,
    onOpen: () => {
      options?.onLiveChange(true);
    },
    onMessage: (data) => {
      ingest(data);
    },
    onDisconnect: () => {
      options?.onLiveChange(false);
    },
  });
}

export function startStateSync(): void {
  startStateTransport();
}

export function stopStateSync(): void {
  stopStateTransport();
  options?.onLiveChange(false);
}

function ingest(data: unknown): boolean {
  const frame = parseStatePushFrame(data);

  if (frame === null || options === null) return false;

  const current = options.currentState();
  const fresh =
    current === null ||
    frame.revision > current.revision ||
    frame.state.uptimeMs < current.uptimeMs;

  if (fresh) options.applyState(frame.state);

  if (
    frame.kind === "device" ||
    frame.kind === "midi" ||
    frame.kind === "pairing"
  )
    options.onAuxiliaryChange();

  return true;
}
