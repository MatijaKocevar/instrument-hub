import type { Client } from "openapi-fetch";

import type { RequestGuard } from "./client";
import type { paths } from "./schema";
import type {
  ControlMidiInput,
  ControlMidiInputUpdate,
  ControlMidiState,
} from "./types";

export interface MidiEndpoints {
  getMidi(options?: { signal?: AbortSignal }): Promise<ControlMidiState>;

  updateMidiInput(
    patch: ControlMidiInputUpdate,
    options?: { signal?: AbortSignal },
  ): Promise<ControlMidiState>;

  setMidiInput(
    id: string,
    enabled: boolean,
    options?: { signal?: AbortSignal },
  ): Promise<ControlMidiState>;

  startMidiLatency(
    id: string,
    options?: { signal?: AbortSignal },
  ): Promise<ControlMidiState>;
}

type NetworkLatency = NonNullable<ControlMidiInput["networkLatency"]>;
type RoutingSource = ControlMidiState["routingSources"][number];
type LatencyMeasurement = NonNullable<ControlMidiInput["latencyMeasurement"]>;

function isNetworkLatency(value: unknown): value is NetworkLatency {
  if (value === null || typeof value !== "object") return false;

  const latency = value as Partial<NetworkLatency>;

  return (
    typeof latency.roundTripMs === "number" &&
    typeof latency.p95Ms === "number" &&
    typeof latency.oneWayMs === "number" &&
    typeof latency.browserMs === "number" &&
    typeof latency.browserP95Ms === "number" &&
    typeof latency.samples === "number" &&
    typeof latency.ageMs === "number"
  );
}

function isLatencyMeasurement(value: unknown): value is LatencyMeasurement {
  if (value === null || typeof value !== "object") return false;

  const measurement = value as Partial<LatencyMeasurement>;

  return (
    (measurement.state === "running" || measurement.state === "done") &&
    typeof measurement.remainingMs === "number" &&
    typeof measurement.samples === "number" &&
    typeof measurement.roundTripMs === "number" &&
    typeof measurement.p95Ms === "number" &&
    typeof measurement.maxMs === "number" &&
    typeof measurement.oneWayMs === "number" &&
    typeof measurement.browserMs === "number" &&
    typeof measurement.browserP95Ms === "number" &&
    typeof measurement.browserMaxMs === "number"
  );
}

function isMidiInput(value: unknown): value is ControlMidiInput {
  if (value === null || typeof value !== "object") return false;

  const input = value as Partial<ControlMidiInput>;

  return (
    typeof input.id === "string" &&
    typeof input.name === "string" &&
    (input.role === "launchpad" ||
      input.role === "keyboard" ||
      input.role === "grid") &&
    typeof input.port === "string" &&
    typeof input.enabled === "boolean" &&
    typeof input.open === "boolean" &&
    typeof input.handshake === "boolean" &&
    typeof input.leds === "boolean" &&
    typeof input.noteBase === "number" &&
    typeof input.learnedNotes === "number" &&
    typeof input.learnActive === "boolean" &&
    typeof input.events === "number" &&
    typeof input.lastEvent === "string" &&
    typeof input.error === "string" &&
    (input.networkLatency === undefined ||
      isNetworkLatency(input.networkLatency)) &&
    (input.latencyMeasurement === undefined ||
      isLatencyMeasurement(input.latencyMeasurement))
  );
}

function isRoutingSource(value: unknown): value is RoutingSource {
  if (value === null || typeof value !== "object") return false;

  const source = value as Partial<RoutingSource>;

  return (
    typeof source.id === "string" &&
    typeof source.name === "string" &&
    (source.kind === "all" ||
      source.kind === "input" ||
      source.kind === "virtual") &&
    typeof source.available === "boolean"
  );
}

function isMidiState(value: unknown): value is ControlMidiState {
  if (value === null || typeof value !== "object") return false;

  const candidate = value as Partial<ControlMidiState>;

  return (
    Array.isArray(candidate.inputs) &&
    candidate.inputs.every(isMidiInput) &&
    typeof candidate.inputCount === "number" &&
    Array.isArray(candidate.routingSources) &&
    candidate.routingSources.every(isRoutingSource) &&
    typeof candidate.error === "string"
  );
}

function requireMidiState(
  guard: RequestGuard,
  data: ControlMidiState | undefined,
  error: unknown,
  status: number,
  what: string,
): ControlMidiState {
  if (data !== undefined && isMidiState(data)) return data;

  return guard.fail(error, status, what);
}

export function createMidiEndpoints(
  client: Client<paths>,
  guard: RequestGuard,
): MidiEndpoints {
  return {
    async getMidi(requestOptions) {
      const { data, error, response } = await client.GET("/midi", {
        ...(requestOptions?.signal !== undefined
          ? { signal: requestOptions.signal }
          : {}),
      });

      return requireMidiState(guard, data, error, response.status, "GET /midi");
    },

    async updateMidiInput(patch, requestOptions) {
      const { data, error, response } = await client.POST("/midi/inputs", {
        body: patch,
        ...(requestOptions?.signal !== undefined
          ? { signal: requestOptions.signal }
          : {}),
      });

      return requireMidiState(
        guard,
        data,
        error,
        response.status,
        "POST /midi/inputs",
      );
    },

    async setMidiInput(id, enabled, requestOptions) {
      const { data, error, response } = await client.POST("/midi/inputs", {
        body: { id, enabled },
        ...(requestOptions?.signal !== undefined
          ? { signal: requestOptions.signal }
          : {}),
      });

      return requireMidiState(
        guard,
        data,
        error,
        response.status,
        "POST /midi/inputs",
      );
    },

    async startMidiLatency(id, requestOptions) {
      const { data, error, response } = await client.POST("/midi/latency", {
        body: { id },
        ...(requestOptions?.signal !== undefined
          ? { signal: requestOptions.signal }
          : {}),
      });

      return requireMidiState(
        guard,
        data,
        error,
        response.status,
        "POST /midi/latency",
      );
    },
  };
}
