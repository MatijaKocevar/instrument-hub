import type { MeterSocketFactory, MeterSocketLike } from "./meter-socket";

export interface MeterTransportOptions {
  readonly url: string;
  readonly socketFactory: MeterSocketFactory;
  readonly reconnectBaseMs: number;
  readonly reconnectMaxMs: number;
  readonly onOpen: () => void;
  readonly onMessage: (data: unknown) => void;
  readonly onDisconnect: () => void;
}

export interface MeterTransport {
  start(): void;
  stop(): void;
}

export function createMeterTransport(
  options: MeterTransportOptions,
): MeterTransport {
  let socket: MeterSocketLike | null = null;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  let reconnectDelayMs = options.reconnectBaseMs;
  let running = false;

  const scheduleReconnect = (): void => {
    if (!running || reconnectTimer !== null) return;

    const delay = reconnectDelayMs;
    reconnectDelayMs = Math.min(options.reconnectMaxMs, reconnectDelayMs * 2);

    reconnectTimer = setTimeout(() => {
      reconnectTimer = null;
      connect();
    }, delay);
  };

  const connect = (): void => {
    if (!running || options.url.length === 0) return;

    let nextSocket: MeterSocketLike;

    try {
      nextSocket = options.socketFactory(options.url);
    } catch {
      scheduleReconnect();
      return;
    }

    socket = nextSocket;

    nextSocket.addEventListener("open", () => {
      if (socket !== nextSocket) return;

      reconnectDelayMs = options.reconnectBaseMs;
      options.onOpen();
    });

    nextSocket.addEventListener("message", (event) => {
      if (socket !== nextSocket) return;

      try {
        options.onMessage(event.data);
      } finally {
        if (socket === nextSocket) nextSocket.send("ack");
      }
    });

    const disconnect = (): void => {
      if (socket !== nextSocket) return;

      socket = null;
      options.onDisconnect();
      scheduleReconnect();
    };

    nextSocket.addEventListener("close", disconnect);
    nextSocket.addEventListener("error", disconnect);
  };

  return {
    start(): void {
      if (running) return;

      running = true;
      connect();
    },
    stop(): void {
      running = false;

      if (reconnectTimer !== null) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }

      const current = socket;
      socket = null;
      current?.close();
    },
  };
}
