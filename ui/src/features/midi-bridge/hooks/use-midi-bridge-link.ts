import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import type { MidiProbeSink } from "../utils/midi-latency";

export type BridgeLinkStatus =
  "idle" | "connecting" | "linked" | "reconnecting" | "closed" | "error";

export interface MidiSendTiming {
  readonly startedAt: number;
  readonly eventTimeStamp: number;
}

export interface MidiBridgeLink {
  readonly status: BridgeLinkStatus;
  readonly error: string | null;
  readonly sendMidi: (data: Uint8Array, timing?: MidiSendTiming) => boolean;
  readonly reconnect: () => void;
}

export interface MidiBridgeLinkOptions {
  readonly baseUrl: string;
  readonly token: string | null;
  readonly clientId: string;
  readonly name: string;
  readonly active: boolean;
  readonly probe?: MidiProbeSink;
}

const HEARTBEAT_MS = 2500;
const PONG_TIMEOUT_MS = 8000;
const PROBE_TAG = 2;
const PROBE_BYTES = 9;

function sendProbeFrame(socket: WebSocket): void {
  const frame = new Uint8Array(PROBE_BYTES);

  frame[0] = PROBE_TAG;
  new DataView(frame.buffer).setBigUint64(
    1,
    BigInt(Math.round(performance.now() * 1000)),
    true,
  );
  socket.send(frame);
}

export function midiBridgeUrl(baseUrl: string, token: string | null): string {
  try {
    const url = new URL(baseUrl);
    url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
    url.pathname = "/midi-input";
    url.search = "";
    url.hash = "";

    if (token !== null && token.length > 0)
      url.searchParams.set("token", token);

    return url.toString();
  } catch {
    return "";
  }
}

export function useMidiBridgeLink(
  options: MidiBridgeLinkOptions,
): MidiBridgeLink {
  const url = useMemo(
    () => midiBridgeUrl(options.baseUrl, options.token),
    [options.baseUrl, options.token],
  );
  const [status, setStatus] = useState<BridgeLinkStatus>("idle");
  const [error, setError] = useState<string | null>(null);

  const socketRef = useRef<WebSocket | null>(null);
  const retryRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const heartbeatRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastPongRef = useRef(0);
  const attemptRef = useRef(0);
  const pingSentRef = useRef(0);
  const probeRef = useRef<MidiProbeSink | null>(options.probe ?? null);

  useEffect(() => {
    probeRef.current = options.probe ?? null;
  }, [options.probe]);

  const clearTimers = useCallback((): void => {
    if (retryRef.current !== null) {
      clearTimeout(retryRef.current);
      retryRef.current = null;
    }

    if (heartbeatRef.current !== null) {
      clearInterval(heartbeatRef.current);
      heartbeatRef.current = null;
    }
  }, []);

  const connect = useCallback((): void => {
    clearTimers();

    const previous = socketRef.current;
    socketRef.current = null;
    previous?.close();

    if (url.length === 0) {
      setStatus("error");
      setError("The control API address is not valid");
      return;
    }

    let socket: WebSocket;

    try {
      socket = new WebSocket(url);
    } catch {
      setStatus("error");
      setError("This browser could not open the MIDI socket");
      return;
    }

    socketRef.current = socket;
    socket.binaryType = "arraybuffer";
    setStatus("connecting");
    setError(null);

    const retry = (): void => {
      if (socketRef.current !== socket) return;

      socketRef.current = null;
      clearTimers();
      setStatus("reconnecting");

      const delay = Math.min(5000, 400 * 2 ** attemptRef.current);
      attemptRef.current += 1;
      retryRef.current = setTimeout(() => {
        retryRef.current = null;
        connect();
      }, delay);
    };

    socket.addEventListener("open", () => {
      if (socketRef.current !== socket) return;

      socket.send(
        JSON.stringify({
          type: "hello",
          id: options.clientId,
          name: options.name,
        }),
      );

      lastPongRef.current = Date.now();
      heartbeatRef.current = setInterval(() => {
        if (socket.readyState !== WebSocket.OPEN) return;

        if (Date.now() - lastPongRef.current > PONG_TIMEOUT_MS) {
          socket.close();
          return;
        }

        pingSentRef.current = performance.now();
        socket.send(JSON.stringify({ type: "ping" }));
      }, HEARTBEAT_MS);
    });

    socket.addEventListener("message", (event) => {
      if (event.data instanceof ArrayBuffer) {
        const probe = probeRef.current;

        if (probe === null || event.data.byteLength !== PROBE_BYTES) return;

        const bytes = new Uint8Array(event.data);

        if (bytes[0] !== PROBE_TAG) return;

        const sent = Number(new DataView(event.data).getBigUint64(1, true));

        probe.recordRtt((performance.now() * 1000 - sent) / 1000);

        return;
      }

      if (typeof event.data !== "string") return;

      try {
        const parsed: unknown = JSON.parse(event.data);

        if (
          parsed === null ||
          typeof parsed !== "object" ||
          !("type" in parsed)
        )
          return;

        const type = (parsed as { type?: unknown }).type;

        if (type === "ready") {
          attemptRef.current = 0;
          lastPongRef.current = Date.now();
          setStatus("linked");
          setError(null);
        } else if (type === "pong") {
          lastPongRef.current = Date.now();

          const probe = probeRef.current;
          const pingSentAt = pingSentRef.current;

          if (probe !== null && pingSentAt > 0)
            probe.recordRtt(performance.now() - pingSentAt);

          pingSentRef.current = 0;
        }
      } catch {}
    });

    socket.addEventListener("close", () => {
      retry();
    });

    socket.addEventListener("error", () => {
      if (socketRef.current !== socket) return;

      setError("The engine closed the MIDI link");
    });
  }, [clearTimers, options.clientId, options.name, url]);

  useEffect(() => {
    if (!options.active) {
      const socket = socketRef.current;
      socketRef.current = null;
      socket?.close();
      clearTimers();
      attemptRef.current = 0;
      setStatus("idle");
      setError(null);
      return;
    }

    attemptRef.current = 0;
    connect();

    return () => {
      const socket = socketRef.current;
      socketRef.current = null;
      socket?.close();
      clearTimers();
    };
  }, [clearTimers, connect, options.active]);

  useEffect(() => {
    const onVisibilityChange = (): void => {
      if (!options.active) return;

      if (document.visibilityState !== "visible") return;

      if (socketRef.current === null) {
        attemptRef.current = 0;
        connect();
      }
    };

    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [connect, options.active]);

  useEffect(() => {
    if (!options.active) return;

    const timer = window.setInterval(() => {
      const socket = socketRef.current;
      const probe = probeRef.current;

      if (
        socket === null ||
        socket.readyState !== WebSocket.OPEN ||
        probe === null
      )
        return;

      const report = probe.report();

      if (report === null) return;

      try {
        socket.send(JSON.stringify({ type: "latency", ...report }));
      } catch {}
    }, 2000);

    return () => {
      window.clearInterval(timer);
    };
  }, [options.active]);

  const sendMidi = useCallback(
    (data: Uint8Array, timing?: MidiSendTiming): boolean => {
      const socket = socketRef.current;

      if (socket === null || socket.readyState !== WebSocket.OPEN) return false;

      const frame = new Uint8Array(data.length + 1);
      frame[0] = 1;
      frame.set(data, 1);

      try {
        socket.send(frame);

        const probe = probeRef.current;

        if (timing === undefined || probe === null) return true;

        probe.recordEvent(timing.startedAt, timing.eventTimeStamp);

        try {
          sendProbeFrame(socket);
        } catch {}

        return true;
      } catch {
        return false;
      }
    },
    [],
  );

  const reconnect = useCallback((): void => {
    if (!options.active) return;

    attemptRef.current = 0;
    connect();
  }, [connect, options.active]);

  return { status, error, sendMidi, reconnect };
}
