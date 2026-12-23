import {
  defaultStateSocketFactory,
  type StateSocketFactory,
  type StateSocketLike,
} from "./state-socket";
import { liveRecordingUrlFor } from "./live-recording-url";
import {
  applyLiveRecordingFramesToStore,
  resetLiveRecordingStore,
} from "../live-recording-store";
import type { LiveRecordingFrame } from "../types/live-recording";
import { parseLiveRecordingFrame } from "../utils/live-recording";

export interface LiveRecordingSyncOptions {
  readonly baseUrl: string;
  readonly socketFactory?: StateSocketFactory;
  readonly reconnectBaseMs: number;
  readonly reconnectMaxMs: number;
}

let options: LiveRecordingSyncOptions | null = null;
let socket: StateSocketLike | null = null;
let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
let reconnectDelayMs = 0;
let running = false;
let frameHandle: number | null = null;
let pendingFrames: LiveRecordingFrame[] = [];

function flushFrames(): void {
  frameHandle = null;

  if (pendingFrames.length === 0) return;

  let frames = pendingFrames;
  pendingFrames = [];

  for (let index = frames.length - 1; index >= 0; index -= 1) {
    if (frames[index]?.kind === "snapshot") {
      frames = frames.slice(index);
      break;
    }
  }

  applyLiveRecordingFramesToStore(frames);
}

function scheduleFrame(): void {
  if (frameHandle !== null) return;

  if (typeof requestAnimationFrame === "function") {
    frameHandle = requestAnimationFrame(() => {
      flushFrames();
    });
  } else {
    frameHandle = setTimeout(() => {
      flushFrames();
    }, 16) as unknown as number;
  }
}

function clearScheduledFrame(): void {
  if (frameHandle === null) return;

  if (typeof cancelAnimationFrame === "function")
    cancelAnimationFrame(frameHandle);
  else clearTimeout(frameHandle);

  frameHandle = null;
}

function ingest(data: unknown): void {
  const frame = parseLiveRecordingFrame(data);

  if (frame === null) return;

  pendingFrames.push(frame);
  scheduleFrame();
}

function scheduleReconnect(): void {
  if (!running || reconnectTimer !== null || options === null) return;

  const delay = reconnectDelayMs;
  reconnectDelayMs = Math.min(options.reconnectMaxMs, reconnectDelayMs * 2);

  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    connect();
  }, delay);
}

function connect(): void {
  if (!running || options === null) return;

  const url = liveRecordingUrlFor(options.baseUrl);

  if (url.length === 0) return;

  let nextSocket: StateSocketLike;

  try {
    nextSocket = (options.socketFactory ?? defaultStateSocketFactory)(url);
  } catch {
    scheduleReconnect();
    return;
  }

  socket = nextSocket;

  nextSocket.addEventListener("open", () => {
    if (socket !== nextSocket || options === null) return;

    reconnectDelayMs = options.reconnectBaseMs;
  });

  nextSocket.addEventListener("message", (event) => {
    if (socket !== nextSocket) return;

    ingest(event.data);
  });

  const disconnect = (): void => {
    if (socket !== nextSocket) return;

    socket = null;
    pendingFrames = [];
    clearScheduledFrame();
    resetLiveRecordingStore();
    scheduleReconnect();
  };

  nextSocket.addEventListener("close", disconnect);
  nextSocket.addEventListener("error", disconnect);
}

export function configureLiveRecordingSync(
  nextOptions: LiveRecordingSyncOptions,
): void {
  options = nextOptions;
  reconnectDelayMs = nextOptions.reconnectBaseMs;
}

export function startLiveRecordingSync(): void {
  if (running) return;

  running = true;
  reconnectDelayMs = options?.reconnectBaseMs ?? 250;
  connect();
}

export function stopLiveRecordingSync(): void {
  running = false;

  if (reconnectTimer !== null) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }

  clearScheduledFrame();
  pendingFrames = [];

  const current = socket;
  socket = null;
  current?.close();
  resetLiveRecordingStore();
}
