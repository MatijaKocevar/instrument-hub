import {
  defaultStateSocketFactory,
  type StateSocketFactory,
  type StateSocketLike,
} from "./state-socket";

export interface StateTransportOptions {
  readonly url: string;
  readonly socketFactory?: StateSocketFactory;
  readonly reconnectBaseMs: number;
  readonly reconnectMaxMs: number;
  readonly onOpen: () => void;
  readonly onMessage: (data: unknown) => void;
  readonly onDisconnect: () => void;
}

let options: StateTransportOptions | null = null;
let socket: StateSocketLike | null = null;
let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
let reconnectDelayMs = 0;
let running = false;

export function configureStateTransport(next: StateTransportOptions): void {
  options = next;
  reconnectDelayMs = next.reconnectBaseMs;
}

export function startStateTransport(): void {
  if (running) return;

  running = true;
  connect();
}

export function stopStateTransport(): void {
  running = false;

  if (reconnectTimer !== null) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }

  const current = socket;
  socket = null;
  current?.close();
}

function connect(): void {
  if (!running || options === null || options.url.length === 0) return;

  let nextSocket: StateSocketLike;

  try {
    nextSocket = (options.socketFactory ?? defaultStateSocketFactory)(
      options.url,
    );
  } catch {
    scheduleReconnect();
    return;
  }

  socket = nextSocket;

  nextSocket.addEventListener("open", () => {
    if (socket !== nextSocket || options === null) return;

    reconnectDelayMs = options.reconnectBaseMs;
    options.onOpen();
  });

  nextSocket.addEventListener("message", (event) => {
    if (socket !== nextSocket || options === null) return;

    options.onMessage(event.data);
  });

  const disconnect = (): void => {
    if (socket !== nextSocket) return;

    socket = null;
    options?.onDisconnect();
    scheduleReconnect();
  };

  nextSocket.addEventListener("close", disconnect);
  nextSocket.addEventListener("error", disconnect);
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
