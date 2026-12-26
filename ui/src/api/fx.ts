import type { Client } from "openapi-fetch";

import type { RequestGuard } from "./client";
import type { paths } from "./schema";
import type {
  ControlFxChain,
  ControlFxInsertRequest,
  ControlFxInsertUpdate,
  ControlFxMeterState,
  ControlFxSpectrumState,
  ControlFxTunerState,
} from "./types";

export interface FxEndpoints {
  getFxChain(
    slot: number,
    options?: { signal?: AbortSignal },
  ): Promise<ControlFxChain>;

  getFxTuner(
    slot: number,
    index: number,
    options?: { signal?: AbortSignal },
  ): Promise<ControlFxTunerState>;

  getFxSpectrum(
    slot: number,
    index: number,
    options?: { signal?: AbortSignal },
  ): Promise<ControlFxSpectrumState>;

  getFxMeter(
    slot: number,
    index: number,
    options?: { signal?: AbortSignal },
  ): Promise<ControlFxMeterState>;

  addFxInsert(
    slot: number,
    insert: ControlFxInsertRequest,
    options?: { signal?: AbortSignal },
  ): Promise<ControlFxChain>;

  replaceFxChain(
    slot: number,
    chain: readonly ControlFxInsertRequest[],
    options?: { signal?: AbortSignal },
  ): Promise<ControlFxChain>;

  updateFxInsert(
    slot: number,
    index: number,
    update: ControlFxInsertUpdate,
    options?: { signal?: AbortSignal },
  ): Promise<ControlFxChain>;

  removeFxInsert(
    slot: number,
    index: number,
    options?: { signal?: AbortSignal },
  ): Promise<ControlFxChain>;

  reorderFxChain(
    slot: number,
    order: readonly number[],
    options?: { signal?: AbortSignal },
  ): Promise<ControlFxChain>;
}

function isFxChain(value: unknown): value is ControlFxChain {
  if (value === null || typeof value !== "object") return false;

  const candidate = value as Partial<ControlFxChain>;

  return (
    typeof candidate.slot === "number" &&
    typeof candidate.instrumentLatencySamples === "number" &&
    typeof candidate.fxLatencySamples === "number" &&
    typeof candidate.latencySamples === "number" &&
    typeof candidate.latencyMs === "number" &&
    Array.isArray(candidate.inserts) &&
    candidate.inserts.every(
      (insert) =>
        insert !== null &&
        typeof insert === "object" &&
        typeof insert.index === "number" &&
        typeof insert.type === "string" &&
        typeof insert.kind === "string" &&
        typeof insert.id === "string" &&
        typeof insert.name === "string" &&
        typeof insert.bypassed === "boolean" &&
        typeof insert.wet === "number" &&
        typeof insert.latencySamples === "number" &&
        insert.parameters !== null &&
        typeof insert.parameters === "object",
    )
  );
}

function requireChain(
  guard: RequestGuard,
  data: ControlFxChain | undefined,
  error: unknown,
  status: number,
  what: string,
): ControlFxChain {
  if (data !== undefined) {
    if (!isFxChain(data))
      return guard.reject(`${what} returned an unsupported payload`, status);

    return data;
  }

  return guard.fail(error, status, what);
}

export function requireFxChain(
  guard: RequestGuard,
  data: ControlFxChain | undefined,
  error: unknown,
  status: number,
  what: string,
): ControlFxChain {
  return requireChain(guard, data, error, status, what);
}

function isFxTuner(value: unknown): value is ControlFxTunerState {
  if (value === null || typeof value !== "object") return false;

  const candidate = value as Partial<ControlFxTunerState>;

  return (
    typeof candidate.slot === "number" &&
    typeof candidate.index === "number" &&
    typeof candidate.valid === "boolean" &&
    typeof candidate.frequencyHz === "number" &&
    typeof candidate.midiNote === "number" &&
    typeof candidate.cents === "number" &&
    typeof candidate.confidence === "number" &&
    typeof candidate.levelDb === "number"
  );
}

function requireTuner(
  guard: RequestGuard,
  data: ControlFxTunerState | undefined,
  error: unknown,
  status: number,
  what: string,
): ControlFxTunerState {
  if (data !== undefined) {
    if (!isFxTuner(data))
      return guard.reject(`${what} returned an unsupported payload`, status);

    return data;
  }

  return guard.fail(error, status, what);
}

function isFxSpectrum(value: unknown): value is ControlFxSpectrumState {
  if (value === null || typeof value !== "object") return false;

  const candidate = value as Partial<ControlFxSpectrumState>;

  return (
    typeof candidate.slot === "number" &&
    typeof candidate.index === "number" &&
    typeof candidate.minFrequencyHz === "number" &&
    typeof candidate.maxFrequencyHz === "number" &&
    Array.isArray(candidate.bins) &&
    candidate.bins.length > 1 &&
    candidate.bins.every(
      (bin) => typeof bin === "number" && Number.isFinite(bin),
    )
  );
}

function requireSpectrum(
  guard: RequestGuard,
  data: ControlFxSpectrumState | undefined,
  error: unknown,
  status: number,
  what: string,
): ControlFxSpectrumState {
  if (data !== undefined) {
    if (!isFxSpectrum(data))
      return guard.reject(`${what} returned an unsupported payload`, status);

    return data;
  }

  return guard.fail(error, status, what);
}

function isFxMeter(value: unknown): value is ControlFxMeterState {
  if (value === null || typeof value !== "object") return false;

  const candidate = value as Partial<ControlFxMeterState>;

  return (
    typeof candidate.slot === "number" &&
    typeof candidate.index === "number" &&
    typeof candidate.gainReductionDb === "number" &&
    typeof candidate.open === "boolean"
  );
}

function requireMeter(
  guard: RequestGuard,
  data: ControlFxMeterState | undefined,
  error: unknown,
  status: number,
  what: string,
): ControlFxMeterState {
  if (data !== undefined) {
    if (!isFxMeter(data))
      return guard.reject(`${what} returned an unsupported payload`, status);

    return data;
  }

  return guard.fail(error, status, what);
}

export function createFxEndpoints(
  client: Client<paths>,
  guard: RequestGuard,
): FxEndpoints {
  return {
    async getFxChain(slot, requestOptions) {
      const { data, error, response } = await client.GET("/patches/{slot}/fx", {
        params: { path: { slot } },
        ...(requestOptions?.signal !== undefined
          ? { signal: requestOptions.signal }
          : {}),
      });

      return requireChain(
        guard,
        data,
        error,
        response.status,
        `GET /patches/${String(slot)}/fx`,
      );
    },

    async getFxTuner(slot, index, requestOptions) {
      const { data, error, response } = await client.GET(
        "/patches/{slot}/fx/{index}/tuner",
        {
          params: { path: { slot, index } },
          ...(requestOptions?.signal !== undefined
            ? { signal: requestOptions.signal }
            : {}),
        },
      );

      return requireTuner(
        guard,
        data,
        error,
        response.status,
        `GET /patches/${String(slot)}/fx/${String(index)}/tuner`,
      );
    },

    async getFxSpectrum(slot, index, requestOptions) {
      const { data, error, response } = await client.GET(
        "/patches/{slot}/fx/{index}/spectrum",
        {
          params: { path: { slot, index } },
          ...(requestOptions?.signal !== undefined
            ? { signal: requestOptions.signal }
            : {}),
        },
      );

      return requireSpectrum(
        guard,
        data,
        error,
        response.status,
        `GET /patches/${String(slot)}/fx/${String(index)}/spectrum`,
      );
    },

    async getFxMeter(slot, index, requestOptions) {
      const { data, error, response } = await client.GET(
        "/patches/{slot}/fx/{index}/meter",
        {
          params: { path: { slot, index } },
          ...(requestOptions?.signal !== undefined
            ? { signal: requestOptions.signal }
            : {}),
        },
      );

      return requireMeter(
        guard,
        data,
        error,
        response.status,
        `GET /patches/${String(slot)}/fx/${String(index)}/meter`,
      );
    },

    async addFxInsert(slot, insert, requestOptions) {
      const { data, error, response } = await client.POST(
        "/patches/{slot}/fx",
        {
          params: { path: { slot } },
          body: insert,
          ...(requestOptions?.signal !== undefined
            ? { signal: requestOptions.signal }
            : {}),
        },
      );

      return requireChain(
        guard,
        data,
        error,
        response.status,
        `POST /patches/${String(slot)}/fx`,
      );
    },

    async replaceFxChain(slot, chain, requestOptions) {
      const { data, error, response } = await client.PUT("/patches/{slot}/fx", {
        params: { path: { slot } },
        body: { chain: [...chain] },
        ...(requestOptions?.signal !== undefined
          ? { signal: requestOptions.signal }
          : {}),
      });

      return requireChain(
        guard,
        data,
        error,
        response.status,
        `PUT /patches/${String(slot)}/fx`,
      );
    },

    async updateFxInsert(slot, index, update, requestOptions) {
      const { data, error, response } = await client.PATCH(
        "/patches/{slot}/fx/{index}",
        {
          params: { path: { slot, index } },
          body: update,
          ...(requestOptions?.signal !== undefined
            ? { signal: requestOptions.signal }
            : {}),
        },
      );

      return requireChain(
        guard,
        data,
        error,
        response.status,
        `PATCH /patches/${String(slot)}/fx/${String(index)}`,
      );
    },

    async removeFxInsert(slot, index, requestOptions) {
      const { data, error, response } = await client.DELETE(
        "/patches/{slot}/fx/{index}",
        {
          params: { path: { slot, index } },
          ...(requestOptions?.signal !== undefined
            ? { signal: requestOptions.signal }
            : {}),
        },
      );

      return requireChain(
        guard,
        data,
        error,
        response.status,
        `DELETE /patches/${String(slot)}/fx/${String(index)}`,
      );
    },

    async reorderFxChain(slot, order, requestOptions) {
      const { data, error, response } = await client.POST(
        "/patches/{slot}/fx/reorder",
        {
          params: { path: { slot } },
          body: { order: [...order] },
          ...(requestOptions?.signal !== undefined
            ? { signal: requestOptions.signal }
            : {}),
        },
      );

      return requireChain(
        guard,
        data,
        error,
        response.status,
        `POST /patches/${String(slot)}/fx/reorder`,
      );
    },
  };
}
